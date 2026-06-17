# Ban do file do an FindIt

File nay ghi chu nhanh tung nhom file de tra cuu khi bao cao.

## Layout va dieu huong

- `app/_layout.tsx`: layout goc, load font, auth guard, boc app bang ThemeProvider.
- `app/(tabs)/_layout.tsx`: cau hinh bottom tabs.

## Man hinh tab

- `app/(tabs)/index.tsx`: bang tin, tim kiem, loc, cache SQLite, phan trang.
- `app/(tabs)/alerts.tsx`: thong bao realtime, bam thong bao de mo bai.
- `app/(tabs)/messages.tsx`: danh sach phong chat.
- `app/(tabs)/community.tsx`: bai viet cong dong.
- `app/(tabs)/menu.tsx`: menu tai khoan, theme, admin, dang xuat.

## Auth

- `app/auth/login.tsx`: dang nhap.
- `app/auth/register.tsx`: dang ky.
- `services/user-service.tsx`: xu ly Auth va user Firestore.

## Bai viet

- `app/post/create-post.tsx`: tao bai moi.
- `app/post/update-post.tsx`: sua bai.
- `app/post/detail-post.tsx`: chi tiet bai, like, comment, report, Xong/Mo lai.
- `services/post-service.tsx`: logic bai viet, Storage, Firestore, SQLite.
- `components/post-card.tsx`: card bai tren bang tin.
- `components/post-list.tsx`: item bai trong trang ca nhan.

## Chat

- `app/chat/chat.tsx`: man hinh chat.
- `services/chat-service.tsx`: tao room, ma hoa/giai ma, realtime messages.

## Thong bao

- `services/notification-service.tsx`: tao notification, gui tin khan, mark read.
- `app/(tabs)/alerts.tsx`: hien notification.

## Admin

- `app/admin/index.tsx`: dashboard.
- `app/admin/posts.tsx`: quan ly bai viet.
- `app/admin/users.tsx`: quan ly user.

## Cong cu

- `app/tools/map.tsx`: hien bai co toa do tren ban do.
- `app/tools/scan.tsx`: tim/quet nhanh theo tu khoa.

## Cau hinh va dung chung

- `configs/firebase-config.ts`: Firebase app, auth, db, storage.
- `context/ThemeContext.tsx`: theme sang/toi.
- `constants/theme.ts`: bang mau.
- `constants/post.ts`: type post.
- `constants/user.ts`: type user/avatar mac dinh.
- `services/utilities-service.tsx`: format time, upload anh, so khop dia diem, giai ma chat.

## Khong can giai thich tung file

- `node_modules/`: thu vien.
- `dist/`: file build/export.
- `.expo/`: cache Expo.
