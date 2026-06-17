import { auth, db } from "@/configs/firebase-config";
import CryptoJS from 'crypto-js';
import { arrayRemove, arrayUnion, collection, doc, getDoc, increment, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";

// Tao hoac lay phong chat rieng giua 2 user. Room id sap xep userId de khong bi tao trung.
export const getOrCreatePrivateChat = async (targetUserId: string, targetUserName: string, targetUserAvatar: string | null) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Chưa đăng nhập");

    const roomIds = [currentUser.uid, targetUserId].sort();
    const roomId = `private_${roomIds[0]}_${roomIds[1]}`;
    const roomRef = doc(db, 'chatRooms', roomId);

    try {
        const roomSnap = await getDoc(roomRef);
        
        if (!roomSnap.exists()) {
            // Moi phong chat co secretKey rieng de ma hoa noi dung tin nhan.
            const roomSecretKey = CryptoJS.lib.WordArray.random(16).toString();

            await setDoc(roomRef, {
                type: 'private',
                usersIds: [currentUser.uid, targetUserId],
                usersInfos: {
                    [currentUser.uid]: { userName: currentUser.displayName, userAvatar: currentUser.photoURL },
                    [targetUserId]: { userName: targetUserName, userAvatar: targetUserAvatar }
                },
                secretKey: roomSecretKey,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                unreadCounts: {
                    [currentUser.uid]: 0,
                    [targetUserId]: 0
                },
                lastMessage: null,
            });
        }
        return roomId;
    } catch (error) {
        console.error("Lỗi khi tạo phòng chat:", error);
        throw error;
    }
};

// Gui tin nhan: ma hoa text, tao document message va cap nhat lastMessage/unread count bang batch.
export const sendMessage = async (roomId: string, text: string, receiverIds: string[], secretKey: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const encryptedText = CryptoJS.AES.encrypt(text, secretKey).toString();

    const batch = writeBatch(db);

    const messageRef = doc(collection(db, `chatRooms/${roomId}/messages`));
    batch.set(messageRef, {
        text: encryptedText,
        senderId: currentUser.uid,
        type: 'text',
        timestamp: serverTimestamp(),
        readBy: [currentUser.uid]
    });

    const roomRef = doc(db, 'chatRooms', roomId);
    
    const unreadUpdates: any = {};
    receiverIds.forEach(id => {
        if (id !== currentUser.uid) {
            unreadUpdates[`unreadCounts.${id}`] = increment(1);
        }
    });

    batch.update(roomRef, {
        lastMessage: {
            text: encryptedText,
            senderId: currentUser.uid,
            timestamp: serverTimestamp(),
        },
        updatedAt: serverTimestamp(),
        hiddenFor: arrayRemove(...receiverIds),
        ...unreadUpdates
    });

    await batch.commit();
};

// Khi user mo phong chat, reset so tin chua doc cua user do ve 0.
export const markRoomAsRead = async (roomId: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const roomRef = doc(db, 'chatRooms', roomId);
    await updateDoc(roomRef, {
        [`unreadCounts.${currentUser.uid}`]: 0
    });
};

// Lang nghe realtime danh sach phong chat cua user hien tai.
export const subscribeUserChatRooms = (onData: (rooms: any[]) => void, onError?: (error: Error) => void) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        onData([]);
        return () => {};
    }

    const q = query(
        collection(db, 'chatRooms'),
        where('usersIds', 'array-contains', currentUser.uid)
    );

    return onSnapshot(q, (snapshot) => {
        const rooms = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
        })).filter((room: any) => !room.hiddenFor?.includes(currentUser.uid)).sort((a: any, b: any) => {
            const timeA = a.updatedAt?.seconds || a.lastMessage?.timestamp?.seconds || 0;
            const timeB = b.updatedAt?.seconds || b.lastMessage?.timestamp?.seconds || 0;
            return timeB - timeA;
        });

        onData(rooms);
    }, onError);
};

// Lang nghe realtime thong tin mot phong chat.
export const subscribeChatRoom = (roomId: string, onData: (room: any | null) => void, onError?: (error: Error) => void) => {
    return onSnapshot(doc(db, 'chatRooms', roomId), (snapshot) => {
        if (!snapshot.exists()) {
            onData(null);
            return;
        }

        onData({
            id: snapshot.id,
            ...snapshot.data(),
        });
    }, onError);
};

// Lang nghe realtime danh sach tin nhan trong phong chat.
export const subscribeRoomMessages = (roomId: string, onData: (messages: any[]) => void, onError?: (error: Error) => void) => {
    const q = query(
        collection(db, `chatRooms/${roomId}/messages`),
        orderBy('timestamp', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
        onData(snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
        })));
    }, onError);
};

// An phong chat voi user hien tai, khong xoa khoi nguoi con lai.
export const hideChatRoomForCurrentUser = async (roomId: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Chưa đăng nhập');

    await updateDoc(doc(db, 'chatRooms', roomId), {
        [`unreadCounts.${currentUser.uid}`]: 0,
        hiddenFor: arrayUnion(currentUser.uid),
    });
};

// Khi co tin nhan moi, phong chat duoc khoi phuc cho nhung user lien quan.
export const restoreChatRoomForUsers = async (roomId: string, userIds: string[]) => {
    await updateDoc(doc(db, 'chatRooms', roomId), {
        hiddenFor: arrayRemove(...userIds),
    });
};

// Lay thong tin nguoi con lai trong phong chat de hien avatar/ten.
export const getOtherUserInfos = (userInfos: any, userId: string) => {
    if (!userInfos) return [];
    const infos = Object.entries(userInfos).filter(([key]) => key !== userId).map(([key, value]) => ({ userId: key, ...value as any }));
    return infos;
}
