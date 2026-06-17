# Chu thich toan bo do an FindIt

Tai lieu nay giai thich tong quan source code. File chi de doc, khong anh huong app.

## Muc tieu

FindIt giup nguoi dung dang tin mat do/nhat duoc do, tim kiem, lien he, nhan thong bao va quan ly bai viet.

## Kien truc

Ung dung chia thanh 3 lop:

- UI trong `app/` va `components/`.
- Logic nghiep vu trong `services/`.
- Cau hinh, constants, context trong `configs/`, `constants/`, `context/`.

## Du lieu

Firestore collections chinh:

- `users`: thong tin tai khoan, role, isBanned.
- `posts`: bai viet.
- `posts/{postId}/comments`: binh luan.
- `notifications`: thong bao.
- `chatRooms`: phong chat.
- `chatRooms/{roomId}/messages`: tin nhan.
- `reports`: bao cao bai viet.

## Auth guard

`app/_layout.tsx` nghe Firebase Auth. Neu user chua dang nhap thi chuyen ve `/auth/login`; neu da dang nhap thi vao `/(tabs)`.

## Bang tin

Bang tin lay bai cong khai, bo qua bai bi an, bi khoa, hoac da Xong. Bai duoc sap xep uu tien tin khan, sau do moi nhat.

## Dang bai

Khi dang bai, app upload anh len Storage truoc, sau do luu URL anh va thong tin bai vao Firestore.

## Tin khan

Tin khan tao notification cho moi user chua bi khoa. Notification co `postId` de dieu huong vao chi tiet bai.

## Chat

Chat room la phong rieng giua 2 user. Tin nhan duoc ma hoa truoc khi luu Firestore. `onSnapshot` giup UI cap nhat realtime.

## Admin

Admin thao tac qua service, service kiem tra `role === 'admin'` truoc khi cho quan ly bai/user.

## Bao cao nhanh khi demo

1. Gioi thieu app FindIt.
2. Demo dang nhap/dang ky.
3. Demo bang tin, loc, tim kiem.
4. Demo tao bai, anh va vi tri.
5. Demo tin khan va notification.
6. Demo chi tiet bai, chat, comment.
7. Demo Xong/Mo lai.
8. Demo admin an/khoa bai va user.
