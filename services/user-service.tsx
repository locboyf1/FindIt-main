import { auth, db, storage } from "@/configs/firebase-config";
import { googleConfig } from "@/configs/google-config";
import { userType } from "@/constants/user";
import { createUserWithEmailAndPassword, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, signInWithCredential, signInWithEmailAndPassword, updatePassword, updateProfile } from "firebase/auth";
import { collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { deleteObject, ref } from "firebase/storage";
import { updateUserInPost } from "./post-service";
import { formatTime, uploadImage } from "./utilities-service";

// Dang ky tai khoan: tao Firebase Auth user va tao document ho so trong Firestore.
export const registerAccount = async (data: {
    email: string;
    password: string;
    userName: string;
    confirmPassword: string;
}) => {
    try {
        // Validate co ban truoc khi goi Firebase.
        if (!data.userName || !data.email || !data.password) {
            throw new Error('Vui lòng nhập đầy đủ tên, email, mật khẩu và xác nhận mật khẩu');
        }

        if (data.password.length < 8) {
            throw new Error('Mật khẩu phải có ít nhất 8 ký tự');
        }

        if (data.password !== data.confirmPassword) {
            throw new Error('Mật khẩu không khớp');
        }
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        await updateProfile(userCredential.user, {
            displayName: data.userName,
        });
        try {
            // Luu thong tin nghiep vu rieng cua app vao collection users.
            const docRef = await setDoc(doc(db, 'users', userCredential.user.uid), {
                userName: data.userName,
                email: data.email,
                userId: userCredential.user.uid || '',
                isBanned: false,
                role: 'user',
                createdAt: serverTimestamp(),
                userAvatar: null,
                accountType: 'email',
            });
        } catch (error) {
            console.log(error);
            throw new Error('Lỗi khi tạo tài khoản');
        }
        const user = userCredential.user;
        await signInWithEmailAndPassword(auth, data.email, data.password);
    } catch (error: any) {
        let msg = error.message;

        if (msg.includes('auth/invalid-email')) msg = 'Email không hợp lệ';
        if (msg.includes('auth/email-already-in-use')) msg = 'Email đã tồn tại';
        if (msg.includes('auth/weak-password')) msg = 'Mật khẩu không hợp lệ';

        throw new Error(msg);
    }
}

// Dang nhap bang email/password va chan tai khoan da bi admin khoa.
export const loginAccount = async (data: {
    email: string;
    password: string;
}) => {
    if (!data.email || !data.password) {
        throw new Error('Vui lòng nhập đầy đủ email và mật khẩu');
    }

    if (!data.email.includes('@')) {
        throw new Error('Email không hợp lệ');
    }

    if (data.password.length < 8) {
        throw new Error('Mật khẩu không hợp lệ');
    }

    try {

        const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);

        // Kiem tra trang thai khoa tai khoan trong Firestore.
        const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

        if (userDoc.exists() && userDoc.data().isBanned) {
            await auth.signOut();
            throw new Error('Tài khoản của bạn đã bị khóa.');
}
        // const user = auth.currentUser;
        // const docRef = doc(db, 'users', user?.uid || '');
        // await setDoc(docRef, {
        //     userName: user?.displayName || '',
        //     email: user?.email,
        //     isBanned: false,
        //     role: 'user',
        //     createdAt: serverTimestamp(),
        //     userAvatar: user?.photoURL || null,
        // })

    } catch (error: any) {
        console.log(error.message);

        let msg = error.message;

        if (msg.includes('auth/invalid-email')) msg = 'Email không hợp lệ';
        if (msg.includes('auth/invalid-credential')) msg = 'Sai email hoặc mật khẩu';
        if (msg.includes('auth/user-not-found')) msg = 'Tài khoản không tồn tại';
        if (msg.includes('auth/wrong-password')) msg = 'Sai mật khẩu';

        throw new Error(msg);
    }
}

// Doi mat khau can xac thuc lai bang mat khau hien tai de dam bao bao mat.
export const changePassword = async (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}) => {
    try {
        const user = auth.currentUser;
        if (!user) {
            throw new Error('Bạn chưa đăng nhập');
        }

        if (!data.currentPassword || !data.newPassword || !data.confirmPassword) {
            throw new Error('Vui lòng nhập đầy đủ mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới');
        }

        if (data.newPassword.length < 8) {
            throw new Error('Mật khẩu mới phải có ít nhất 8 ký tự');
        }

        if (data.newPassword !== data.confirmPassword) {
            throw new Error('Mật khẩu mới và xác nhận mật khẩu mới không khớp');
        }

        const credential = EmailAuthProvider.credential(user.email || '', data.currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, data.newPassword);
    } catch (error: any) {
        console.log("Có lỗi khi đổi mật khẩu: ", error);
        if (error.message.includes('auth/invalid-credential')) {
            throw new Error('Sai mật khẩu hiện tại');
        } else {
            throw error;
        }
    }
}

// Cap nhat ten/avatar: cap nhat Firebase Auth, Firestore va dong bo vao cac bai viet cua user.
export const updateAccount = async (data: {
    name: string;
    avatar: string | null;
}) => {
    try {
        const user = auth.currentUser;
        if (!user) {
            throw new Error('Bạn chưa đăng nhập');
        }

        if (!data.name) {
            throw new Error('Tên hiển thị không được để trống.');
        }
        const oldPhotoUrl = user.photoURL;
        let finalPhotoUrl = oldPhotoUrl;
        let hasNewImage = false;
        if (data.avatar && !data.avatar.startsWith('http')) {
            finalPhotoUrl = await uploadImage(data.avatar, 'avatars');
            hasNewImage = true;
        }
        await updateProfile(user, {
            displayName: data.name,
            photoURL: finalPhotoUrl
        })

        updateUserInPost(user.uid, data.name, finalPhotoUrl || '');

        if (hasNewImage && oldPhotoUrl && oldPhotoUrl.includes('firebasestorage.googleapis.com')) {
            try {
                const oldImageRef = ref(storage, oldPhotoUrl);
                await deleteObject(oldImageRef);
            } catch (delError) {
                console.log("Lỗi khi xóa tệp ảnh đại diện: ", delError);
            }
        }
        const docRef = doc(db, 'users', user.uid);
        const docSnapshot = await getDoc(docRef);

        const batch = writeBatch(db);
        batch.update(docSnapshot.ref, {
            userName: data.name,
            userAvatar: finalPhotoUrl
        });
        await batch.commit();
    } catch (error: any) {
        console.log("Có lỗi khi cập nhật thông tin: ", error);
        throw error;
    }
}

// Lay thong tin user theo id de hien trang ca nhan hoac thong tin nguoi dang.
export const getUserById = async (userId: string) => {
    try {
        const docRef = doc(db, 'users', userId);
        const docSnapshot = await getDoc(docRef);
        if (docSnapshot.exists()) {
            const data = docSnapshot.data();
            return {
                id: docSnapshot.id,
                ...data,
                time: formatTime(data.createdAt),
            } as userType;
        } else {
            return null;
        }
    } catch (error) {
        console.log("Có lỗi khi lấy thông tin người dùng: ", error);
        throw new Error('Lỗi khi lấy thông tin người dùng');
    }
}

export const loginWithGoogle = async () => {
    const { GoogleSignin } = require('@react-native-google-signin/google-signin');
    
    try {
        await GoogleSignin.hasPlayServices();
        const userInfo = await GoogleSignin.signIn();
        const idToken = userInfo.data?.idToken;
        const credential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(auth, credential);
        const user = userCredential.user;

        const userDoc = await getUserById(user.uid);
        const userRef = doc(db, 'users', user.uid);
        if (!userDoc) {
            await setDoc(userRef, {
                userName: user.displayName,
                email: user.email,
                isBanned: false,
                role: 'user',
                createdAt: serverTimestamp(),
                userAvatar: user.photoURL,
                'accountType': 'google',
            });
        }
        return user;
    } catch (error: any) {
        console.log("Có lỗi khi đăng nhập bằng Google: ", error);
        throw new Error('Lỗi khi đăng nhập bằng Google, vui lòng thử lại');
    }
}

export const loginWithGithub = async () => {
    throw new Error('Chưa cấu hình GitHub OAuth Client ID/Secret cho Firebase Auth. Hãy bật GitHub provider trong Firebase Console và thêm clientId trước khi dùng đăng nhập GitHub.');
}

export const loginWithApple = async () => {
    throw new Error('Đăng nhập Apple cần cấu hình Apple Sign In và native module expo-apple-authentication trong bản build iOS.');
}

export const googleConfigure = async () => {
    const { GoogleSignin } = require('@react-native-google-signin/google-signin');
    GoogleSignin.configure({
        webClientId: googleConfig.webClientId,
        offlineAccess: true,
    });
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

export const getAllUsers = async () => {
    try {
        await requireAdmin();

        const q = query(
            collection(db, 'users'),
            orderBy('createdAt', 'desc')
        );

        const querySnapshot = await getDocs(q);

        const users = querySnapshot.docs.map((docSnap) => {
            const data = docSnap.data();

            return {
                id: docSnap.id,
                ...data,
                time: formatTime(data.createdAt),
            };
        });

        return users;
    } catch (error) {
        console.log('Có lỗi khi admin lấy danh sách người dùng:', error);
        throw error;
    }
};

export const updateUserBanStatus = async (userId: string, isBanned: boolean) => {
    try {
        await requireAdmin();

        const currentUser = auth.currentUser;

        if (currentUser?.uid === userId) {
            throw new Error('Admin không thể tự khóa tài khoản của mình.');
        }

        const userRef = doc(db, 'users', userId);

        await updateDoc(userRef, {
            isBanned: isBanned,
        });
    } catch (error) {
        console.log('Có lỗi khi cập nhật trạng thái người dùng:', error);
        throw error;
    }
};
