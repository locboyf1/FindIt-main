import { FieldValue, Timestamp } from "firebase/firestore";

export const DEFAULT_AVATAR = require('@/assets/images/default_avatar.jpg');

export interface userType {
    id: string;
    userName: string;
    userAvatar: string | null;
    createdAt: Timestamp | FieldValue | any;
    role: string;
    isBanned: boolean;
    email: string | null;
    accountType: string;
    time? : string;
}

export const Empty_USER: userType = {
    id: '',
    userName: '',
    userAvatar: null,
    createdAt: Timestamp.now(),
    role: '',
    isBanned: false,
    email: null,    
    accountType: '',
    time: '',
}