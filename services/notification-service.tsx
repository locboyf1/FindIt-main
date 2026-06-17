import { auth, db } from "@/configs/firebase-config";
import { addDoc, collection, doc, getDocs, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { formatTime } from "./utilities-service";

export const createNotification = async (data: {
    userId: string;
    title: string;
    body: string;
    type?: string;
    postId?: string;
    image?: string | null;
}) => {
    if (!data.userId) return;

    await addDoc(collection(db, 'notifications'), {
        userId: data.userId,
        title: data.title,
        body: data.body,
        type: data.type || 'system',
        postId: data.postId || null,
        image: data.image || null,
        isRead: false,
        createdAt: serverTimestamp(),
    });
};

// Gui thong bao tin khan cho tat ca user chua bi khoa. Moi notification co postId de bam vao xem bai.
export const createUrgentPostNotifications = async (data: {
    postId: string;
    title: string;
    location: string;
    image?: string | null;
}) => {
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const recipients = usersSnapshot.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
        .filter((user: any) => !user.isBanned);

    // Firestore batch co gioi han 500 thao tac, dung 450 de chua du phong an toan.
    const batchLimit = 450;

    for (let index = 0; index < recipients.length; index += batchLimit) {
        const batch = writeBatch(db);
        const batchRecipients = recipients.slice(index, index + batchLimit);

        batchRecipients.forEach((user: any) => {
            const notificationRef = doc(collection(db, 'notifications'));

            batch.set(notificationRef, {
                userId: user.userId || user.id,
                title: 'Tin khẩn cấp mới',
                body: `${data.title}${data.location ? ` - ${data.location}` : ''}`,
                type: 'urgent',
                postId: data.postId,
                image: data.image || null,
                isRead: false,
                createdAt: serverTimestamp(),
            });
        });

        await batch.commit();
    }
};

// Lang nghe notification cua user hien tai theo thoi gian thuc va sap xep moi nhat len dau.
export const subscribeUserNotifications = (
    onData: (notifications: any[]) => void,
    onError?: (error: Error) => void
) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        onData([]);
        return () => {};
    }

    const q = query(
        collection(db, 'notifications'),
        where('userId', '==', currentUser.uid)
    );

    return onSnapshot(q, (snapshot) => {
        const notifications = snapshot.docs.map((docSnap) => {
            const data = docSnap.data();

            return {
                id: docSnap.id,
                ...data,
                time: formatTime(data.createdAt),
            };
        }).sort((a: any, b: any) => {
            const timeA = a.createdAt?.seconds || 0;
            const timeB = b.createdAt?.seconds || 0;
            return timeB - timeA;
        });

        onData(notifications);
    }, onError);
};

export const markNotificationAsRead = async (notificationId: string) => {
    await updateDoc(doc(db, 'notifications', notificationId), {
        isRead: true,
    });
};
