import { PostType } from "@/constants/post";
import * as SQLite from "expo-sqlite";
import { addDoc, arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, increment, limit, orderBy, query, serverTimestamp, startAfter, updateDoc, where, writeBatch } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "../configs/firebase-config";
import { createNotification, createUrgentPostNotifications } from "./notification-service";
import { formatTime } from "./utilities-service";


// Tao bai viet moi: upload anh, luu Firestore, va gui thong bao neu la tin khan.
export const createPost = async (data: {
    title: string;
    description: string;
    location: string;
    province: { id: number, name: string } | null;
    ward: { id: number, name: string } | null;
    coords?: { latitude: number, longitude: number } | null;
    type: 'lost' | 'found';
    image: string;
    isUrgent?: boolean;
}) => {

    const user = auth.currentUser;

    if (!user) {
        throw new Error('Bạn cần đăng nhập để thực hiện hành động này.');
    }

    try {
        const imageUrl = await uploadImage(data.image);

        const docRef = await addDoc(collection(db, 'posts'), {
            title: data.title,
            description: data.description,
            location: data.location,
            provinceId: data.province?.id,
            provinceName: data.province?.name,
            wardId: data.ward?.id,
            wardName: data.ward?.name,
            geo: data.coords ? {
                lat: data.coords.latitude,
                lng: data.coords.longitude
            } : null,
            type: data.type,
            image: imageUrl,
            userId: user.uid,
            userName: user.displayName,
            userAvatar: user.photoURL || null,
            createdAt: serverTimestamp(),
            status: 'open',
            isHidden: false,
            isBanned: false,
            isUrgent: !!data.isUrgent,
            likeCount: 0,
            likedBy: [],
            commentCount: 0,
        });

        // Tin khan can thong bao den moi tai khoan de co the bam vao xem chi tiet bai.
        if (data.isUrgent) {
            try {
                await createUrgentPostNotifications({
                    postId: docRef.id,
                    title: data.title,
                    location: data.location,
                    image: imageUrl,
                });
            } catch (notificationError) {
                console.log("Có lỗi khi gửi thông báo tin khẩn: ", notificationError);
            }
        }
    } catch (error) {
        console.log("Có lỗi khi tạo bài viết: ", error);
        throw error;
    }

}

// Upload anh bai viet len Firebase Storage va tra ve URL luu trong document post.
const uploadImage = async (image: string) => {
    try {
        const response = await fetch(image);
        const blob = await response.blob();

        const filename = 'posts/' + Date.now() + '-' + Math.random().toString(36).substring(7) + '.jpg';
        const storageRef = ref(storage, filename);

        await uploadBytes(storageRef, blob);

        const downloadUrl = await getDownloadURL(storageRef);
        return downloadUrl;
    } catch (error) {
        console.log("Có lỗi khi upload ảnh: ", error);
        throw error;
    }
}


// Lay bai viet hien tren bang tin: chi hien bai cong khai va chua duoc danh dau "xong".
export const getPosts = async (limitNum: number = 10, lastVisibleDoc: any = null) => {
    try {
        let q;
        if (lastVisibleDoc) {
            q = query(collection(db, 'posts'),
                where('isHidden', '==', false),
                where('isBanned', '==', false),
                orderBy('createdAt', 'desc'),
                startAfter(lastVisibleDoc),
                limit(limitNum))
        }
        else {
            q = query(collection(db, 'posts'),
                where('isHidden', '==', false),
                where('isBanned', '==', false),
                orderBy('createdAt', 'desc'),
                limit(limitNum))
        }
        const querySnapshot = await getDocs(q);

        const querySs = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title,
                status: data.status || 'open',
                type: data.type,
                location: data.location,
                province: {
                    id: data.provinceId,
                    name: data.provinceName
                },
                ward: {
                    id: data.wardId,
                    name: data.wardName
                },
                geo: data.geo,
                image: data.image,
                createdAt: data.createdAt,
                userId: data.userId,
                userName: data.userName,
                userAvatar: data.userAvatar,
                viewCount: data.viewCount,
                isUrgent: !!data.isUrgent,
                likeCount: data.likeCount || 0,
                commentCount: data.commentCount || 0,
                time: formatTime(data.createdAt),
            };
        }).filter((post: any) => post.status !== 'resolved').sort((a: any, b: any) => {
            if (a.isUrgent !== b.isUrgent) return a.isUrgent ? -1 : 1;
            const timeA = a.createdAt?.seconds || 0;
            const timeB = b.createdAt?.seconds || 0;
            return timeB - timeA;
        })

        const lastDoc = querySnapshot.docs.length > 0 ? querySnapshot.docs[querySnapshot.docs.length - 1] : null;
        return {
            posts: querySs,
            lastDoc: lastDoc,
        }

    } catch (error) {
        console.log("Có lỗi khi lấy bài viết: ", error);
        throw error;
    }
}

export const updateUserInPost = async (userId: string, userName: string, userAvatar: string) => {
    try {
        const q = query(collection(db, 'posts'), where('userId', '==', userId));
        const querySnapshot = await getDocs(q);

        const batch = writeBatch(db);

        querySnapshot.forEach(async (doc) => {
            batch.update(doc.ref, {
                userName: userName,
                userAvatar: userAvatar,
            });
        });

        await batch.commit();
    } catch (error) {
        console.log("Có lỗi khi cập nhật bài viết: ", error);
        throw error;
    }
}

export const getPostById = async (postId: string) => {
    try {
        const docRef = doc(db, 'posts', postId);
        const docSnapshot = await getDoc(docRef);

        if (docSnapshot.exists()) {
            const data = docSnapshot.data();
            return {
                id: docSnapshot.id,
                ...data,
                time: formatTime(data.createdAt),
            };
        }
        else {
            return null;
        }
    } catch (error) {
        console.log("Có lỗi khi lấy bài viết: ", error);
        throw error;
    }
}

export const updatePost = async (id: string, data: any) => {
    const user = auth.currentUser;

    if (!user) {
        throw new Error('Bạn cần đăng nhập để thực hiện hành động này.');
    }

    try {
        const docRef = doc(db, 'posts', id);
        const docSnap = await getDoc(docRef);
        const oldImage = docSnap.data()?.image;
        let finalImageUrl = data.image;
        let hasNewImage = false;

        if (data.image !== oldImage && data.image !== null) {
            hasNewImage = true;
            finalImageUrl = await uploadImage(data.image);
        }

        await updateDoc(docRef, {
            title: data.title,
            description: data.description,
            location: data.location,
            provinceId: data.province?.id,
            provinceName: data.province?.name,
            wardId: data.ward?.id,
            wardName: data.ward?.name,
            geo: data.coords ? {
                lat: data.coords.latitude,
                lng: data.coords.longitude
            } : null,
            type: data.type,
            image: finalImageUrl,
            userId: user.uid,
            userName: user.displayName,
            userAvatar: user.photoURL,
            isUrgent: !!data.isUrgent,
        });

        if (hasNewImage && oldImage && oldImage.includes('firebasestorage.googleapis.com')) {
            try {
                const oldImageRef = ref(storage, oldImage);
                await deleteObject(oldImageRef);
            } catch (delError) {
                console.log("Lỗi khi xóa tệp ảnh bài đăng: ", delError);
            }
        }
    } catch (error) {
        console.log("Có lỗi khi cập nhật bài viết: ", error);
        throw error;
    }

}

export const getPostsByUserId = async (userId: string, isOwner: boolean) => {
    try {
        const q = query(collection(db, 'posts'), where('userId', '==', userId));
        const querySnapshot = await getDocs(q);

        const posts = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title,
                type: data.type,
                location: data.location,
                province: {
                    id: data.provinceId,
                    name: data.provinceName
                },
                ward: {
                    id: data.wardId,
                    name: data.wardName
                },
                geo: data.geo,
                image: data.image,
                createdAt: data.createdAt,
                status: data.status || 'open',
                time: formatTime(data.createdAt),
                userName: data.userName,
                userAvatar: data.userAvatar,
                isHidden: data.isHidden,
                isBanned: data.isBanned,
                isUrgent: !!data.isUrgent,
                likeCount: data.likeCount || 0,
                commentCount: data.commentCount || 0,
            };
        }).sort((a, b) => {
            if (a.isUrgent !== b.isUrgent) return a.isUrgent ? -1 : 1;
            const timeA = a.createdAt?.seconds || 0;
            const timeB = b.createdAt?.seconds || 0;
            return timeB - timeA;
        });
        if (isOwner) {
            return posts;
        } else {
            return posts.filter((post: any) => !post.isHidden && !post.isBanned && post.status !== 'resolved');
        }
    } catch (error) {
        console.log("Có lỗi khi lấy bài viết: ", error);
        throw error;
    }
}

export const togglePostLike = async (postId: string, liked: boolean) => {
    const user = auth.currentUser;

    if (!user) {
        throw new Error('Bạn cần đăng nhập để thả tim bài viết.');
    }

    const postRef = doc(db, 'posts', postId);

    await updateDoc(postRef, {
        likedBy: liked ? arrayRemove(user.uid) : arrayUnion(user.uid),
        likeCount: increment(liked ? -1 : 1),
    });
};

export const addPostComment = async (postId: string, text: string) => {
    const user = auth.currentUser;
    const cleanText = text.trim();

    if (!user) {
        throw new Error('Bạn cần đăng nhập để bình luận.');
    }

    if (!cleanText) {
        throw new Error('Vui lòng nhập nội dung bình luận.');
    }

    await addDoc(collection(db, `posts/${postId}/comments`), {
        text: cleanText,
        userId: user.uid,
        userName: user.displayName || user.email || 'Người dùng',
        userAvatar: user.photoURL || null,
        createdAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'posts', postId), {
        commentCount: increment(1),
    });
};

export const getPostComments = async (postId: string) => {
    const q = query(
        collection(db, `posts/${postId}/comments`),
        orderBy('createdAt', 'desc'),
        limit(30)
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((docSnap) => {
        const data = docSnap.data();

        return {
            id: docSnap.id,
            ...data,
            time: formatTime(data.createdAt),
        };
    });
};

// Chuyen trang thai open/resolved. Trang thai resolved se lam bai an khoi bang tin.
export const changeStatusPost = async (id: string) => {
    try {
        const user = auth.currentUser;
        if (!user) {
            throw new Error('Bạn cần đăng nhập để thực hiện hành động này.');
        }
        const docRef = doc(db, 'posts', id);
        const docSnap = await getDoc(docRef);
        const status = docSnap.data()?.status;
        let newStatus = 'open';
        if (status == 'open') {
            newStatus = 'resolved'
        }
        else if (status == 'resolved') {
            newStatus = 'open'
        }
        await updateDoc(docRef, {
            status: newStatus,
        });
    } catch (error) {
        console.log("Có lỗi khi đổi trạng thái bài viết: ", error);
        throw error;
    }
}

export const reportPost = async (postId: string, reason: string) => {
    const user = auth.currentUser;

    if (!user) {
        throw new Error('Bạn cần đăng nhập để báo cáo bài viết.');
    }

    if (!reason.trim()) {
        throw new Error('Vui lòng chọn lý do báo cáo.');
    }

    const postRef = doc(db, 'posts', postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
        throw new Error('Không tìm thấy bài viết.');
    }

    const postData = postSnap.data();

    if (postData.userId === user.uid) {
        throw new Error('Bạn không thể báo cáo bài viết của chính mình.');
    }

    const duplicateQuery = query(
        collection(db, 'reports'),
        where('postId', '==', postId),
        where('reporterId', '==', user.uid)
    );
    const duplicateSnap = await getDocs(duplicateQuery);

    if (!duplicateSnap.empty) {
        throw new Error('Bạn đã báo cáo bài viết này rồi.');
    }

    await addDoc(collection(db, 'reports'), {
        postId,
        postTitle: postData.title || '',
        postOwnerId: postData.userId || '',
        reporterId: user.uid,
        reporterName: user.displayName || user.email || 'Người dùng',
        reason: reason.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
    });

    await updateDoc(postRef, {
        reportCount: increment(1),
    });

    await createNotification({
        userId: postData.userId,
        title: 'Bài viết của bạn có báo cáo mới',
        body: `${postData.title || 'Bài viết'} đã được báo cáo với lý do: ${reason}`,
        type: 'report',
        postId,
        image: postData.image || null,
    });
}

export const convertSqliteToPostTypes = (posts: any) => {
    if (!posts) {
        return null;
    }
    const converted_posts: PostType[] = posts.map((post: any) => {
        return {
            id: post.id,
            title: post.title,
            description: post.description,
            location: post.location,
            type: post.type,
            status: post.status,
            userId: post.userId,
            userName: post.userName,
            userAvatar: post.userAvatar,
            image: post.image,
            createdAt: { seconds: post.createdAt },
            time: formatTime(post.createdAt),
            geo: {
                lat: post.lat || 0,
                lng: post.lng || 0
            },
            provinceId: post.provinceId,
            provinceName: post.provinceName || '',
            wardId: post.wardId,
            wardName: post.wardName || '',
            isHidden: post.isHidden ? true : false,
            isBanned: post.isBanned ? true : false,
            isUrgent: post.isUrgent ? true : false,
            likeCount: post.likeCount || 0,
            commentCount: post.commentCount || 0,
        }
    })

    return converted_posts;
}

export const convertPostTypesToSqlite = (posts: PostType[]) => {
    if (!posts) {
        return null;
    }
    const converted_posts: any[] = posts.map((post: PostType) => {
        return {
            id: post.id,
            title: post.title,
            description: post.description,
            location: post.location,
            type: post.type,
            status: post.status,
            userId: post.userId,
            userName: post.userName,
            userAvatar: post.userAvatar,
            image: post.image,
            createdAt: post.createdAt?.seconds || post.createdAt,
            lat: post.geo?.lat || 0,
            lng: post.geo?.lng || 0,
            provinceId: post.provinceId || 0,
            provinceName: post.provinceName || '',
            wardId: post.wardId || 0,
            wardName: post.wardName || '',
            isHidden: post.isHidden ? 1 : 0,
            isBanned: post.isBanned ? 1 : 0,
            isUrgent: post.isUrgent ? 1 : 0,
            likeCount: post.likeCount || 0,
            commentCount: post.commentCount || 0,
        }
    })

    return converted_posts;
}

export const loadPostsFromSQLite = (): any[] | null => {
    CreateTablePosts();
    const localDb = SQLite.openDatabaseSync('posts.db');
    try {
        const allRows = localDb.getAllSync("SELECT * FROM posts WHERE status = 'open' ORDER BY isUrgent DESC, createdAt DESC");
        return convertSqliteToPostTypes(allRows);
    } catch (error) {
        console.log("Lỗi đọc dữ liệu từ SQLite:", error);
        return null;
    } finally {
        localDb.closeSync();
    }
};

export const savePostsToSQLite = (postsList: any[]) => {
    CreateTablePosts();
    const localDb = SQLite.openDatabaseSync('posts.db');
    const sqlitePosts = convertPostTypesToSqlite(postsList);
    if (!sqlitePosts) {
        return;
    }
    for (const post of sqlitePosts) {
        localDb.runSync(
            `INSERT OR REPLACE INTO posts (id, title, description, location, type, image, status, isHidden, isBanned, isUrgent, provinceId, provinceName, wardId, wardName, lat, lng, createdAt, userId, userName, userAvatar, viewCount, likeCount, commentCount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            [
                post.id,
                post.title,
                post.description,
                post.location,
                post.type,
                post.image,
                post.status,
                post.isHidden,
                post.isBanned,
                post.isUrgent,
                post.provinceId,
                post.provinceName,
                post.wardId,
                post.wardName,
                post.lat,
                post.lng,
                post.createdAt,
                post.userId,
                post.userName,
                post.userAvatar,
                post.viewCount || 0,
                post.likeCount || 0,
                post.commentCount || 0
            ]
        );
    }
    localDb.closeSync();
};

export const CreateTablePosts = () => {
    const localDb = SQLite.openDatabaseSync('posts.db');
    localDb.execSync(`
        CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        title TEXT,
        description TEXT,
        location TEXT,
        type TEXT,
        image TEXT,
        status TEXT,
        isHidden INTEGER,
        isBanned INTEGER,
        isUrgent INTEGER,
        provinceId INTEGER,
        provinceName TEXT,
        wardId INTEGER,
        wardName TEXT,
        lat REAL,
        lng REAL,
        createdAt INTEGER,
        userId TEXT,
        userName TEXT,
        userAvatar TEXT,
        viewCount INTEGER,
        likeCount INTEGER,
        commentCount INTEGER
        );
    `);

    const columns = localDb.getAllSync('PRAGMA table_info(posts)') as any[];
    const columnNames = columns.map((column) => column.name);

    if (!columnNames.includes('isUrgent')) {
        localDb.execSync('ALTER TABLE posts ADD COLUMN isUrgent INTEGER DEFAULT 0;');
    }

    if (!columnNames.includes('likeCount')) {
        localDb.execSync('ALTER TABLE posts ADD COLUMN likeCount INTEGER DEFAULT 0;');
    }

    if (!columnNames.includes('commentCount')) {
        localDb.execSync('ALTER TABLE posts ADD COLUMN commentCount INTEGER DEFAULT 0;');
    }

    localDb.closeSync();
}
const requireAdmin = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
        throw new Error('Bạn cần đăng nhập để thực hiện hành động này.');
    }

    const userRef = doc(db, 'users', currentUser.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        throw new Error('Không tìm thấy thông tin người dùng.');
    }

    const userData = userSnap.data();

    if (userData.isBanned) {
        throw new Error('Tài khoản của bạn đã bị khóa.');
    }

    if (userData.role !== 'admin') {
        throw new Error('Bạn không có quyền quản trị.');
    }

    return userData;
};

export const getAllPostsForAdmin = async () => {
    try {
        await requireAdmin();

        const q = query(
            collection(db, 'posts'),
            orderBy('createdAt', 'desc')
        );

        const querySnapshot = await getDocs(q);

        const posts = querySnapshot.docs.map((docSnap) => {
            const data = docSnap.data();

            return {
                id: docSnap.id,
                ...data,
                time: formatTime(data.createdAt),
            };
        });

        return posts;
    } catch (error) {
        console.log('Có lỗi khi admin lấy danh sách bài viết:', error);
        throw error;
    }
};

export const updatePostHiddenStatus = async (postId: string, isHidden: boolean) => {
    try {
        await requireAdmin();

        const postRef = doc(db, 'posts', postId);

        await updateDoc(postRef, {
            isHidden: isHidden,
        });
    } catch (error) {
        console.log('Có lỗi khi cập nhật trạng thái ẩn bài viết:', error);
        throw error;
    }
};

export const updatePostBannedStatus = async (postId: string, isBanned: boolean) => {
    try {
        await requireAdmin();

        const postRef = doc(db, 'posts', postId);

        await updateDoc(postRef, {
            isBanned: isBanned,
        });
    } catch (error) {
        console.log('Có lỗi khi cập nhật trạng thái khóa bài viết:', error);
        throw error;
    }
};
