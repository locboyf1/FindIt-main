# Ghi chu bao cao do an FindIt

File nay dung de on bao cao nhanh. No khong tham gia vao qua trinh chay app.

## 1. Y tuong chinh

FindIt la ung dung mobile ho tro dang tin mat do va nhat duoc do. Nguoi dung co the dang bai kem anh, dia diem, vi tri ban do, tim kiem bai viet, binh luan, tha tim, chat va nhan thong bao tin khan cap.

## 2. Cong nghe su dung

- React Native + Expo: xay dung ung dung di dong.
- Expo Router: dieu huong theo cau truc file trong `app/`.
- Firebase Authentication: dang nhap, dang ky, quan ly phien user.
- Firestore: luu user, bai viet, binh luan, chat, thong bao, bao cao.
- Firebase Storage: luu anh bai viet va avatar.
- SQLite: cache danh sach bai viet tren may.
- React Native Maps + Expo Location: chon va hien thi vi tri.
- CryptoJS: ma hoa tin nhan chat.

## 3. Luong chinh cua app

1. User dang nhap/dang ky bang Firebase Auth.
2. Bang tin lay bai viet cong khai tu Firestore.
3. User tao bai, anh upload len Storage, thong tin bai luu vao Firestore.
4. Neu la tin khan, app tao notification cho cac user chua bi khoa.
5. User bam thong bao se mo chi tiet bai theo `postId`.
6. Chu bai bam Xong thi bai an khoi bang tin, bam Mo lai thi hien lai.
7. User co the chat, binh luan, tha tim va bao cao bai.
8. Admin co the quan ly bai viet va tai khoan.

## 4. Bang tin

Bang tin nam o `app/(tabs)/index.tsx`, goi `getPosts()` trong `services/post-service.tsx`.

Dieu kien hien bai:

- `isHidden == false`
- `isBanned == false`
- `status != 'resolved'`

SQLite chi dung de cache, Firestore moi la du lieu chinh.

## 5. Tao bai viet

Man hinh `app/post/create-post.tsx` kiem tra form, sau do goi `createPost()`.

`createPost()` lam 3 viec:

- Upload anh len Firebase Storage.
- Tao document trong collection `posts`.
- Neu `isUrgent == true`, gui notification tin khan.

## 6. Tin khan cap

Tin khan duoc xu ly trong `createUrgentPostNotifications()`:

- Lay danh sach user trong `users`.
- Bo qua user bi khoa.
- Tao notification rieng cho tung user.
- Notification co `postId`, nen bam vao se mo chi tiet bai.

## 7. Xong / Mo lai

Nut Xong/Mo lai nam trong `app/post/detail-post.tsx`.

- `open` -> `resolved`: bai an khoi bang tin.
- `resolved` -> `open`: bai hien lai tren bang tin.

App khong xoa bai de giu lich su va cho phep mo lai.

## 8. Chat

Chat dung `services/chat-service.tsx`.

- Room chat tao tu 2 userId da sap xep de tranh trung phong.
- Tin nhan duoc ma hoa AES bang `secretKey`.
- Firestore `onSnapshot` cap nhat room va messages realtime.

## 9. Admin

Admin duoc nhan dien bang `role: 'admin'` trong document user.

Chuc nang:

- Xem thong ke.
- An/hien bai.
- Khoa/mo khoa bai.
- Khoa/mo khoa user.

Service co kiem tra quyen admin truoc khi thao tac.

## 10. Cau hoi de gap

**Vi sao dung Firebase?**  
Firebase co Auth, Firestore realtime va Storage, phu hop app mobile can dang nhap, realtime va upload anh.

**Vi sao anh khong luu trong Firestore?**  
Anh la file lon nen luu Storage, Firestore chi luu URL.

**Vi sao can SQLite?**  
SQLite giup hien bang tin nhanh hon bang cache tren may.

**Tin khan khac bai thuong the nao?**  
Tin khan duoc uu tien tren bang tin va gui notification cho tat ca user chua bi khoa.

**Bai da Xong co bi xoa khong?**  
Khong, chi doi `status` thanh `resolved`.
