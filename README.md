This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## QRIS GoPay — verifikasi oleh pengurus

Pakasir dinonaktifkan untuk pesanan baru. QRIS yang digunakan adalah foto QRIS statis resmi lembaga, yang dapat dipindai dengan aplikasi pembayaran pendukung QRIS; donor memasukkan nominal sendiri.

1. Donatur memilih program dan nominal, menerima nomor pesanan, lalu scan QRIS. Cocokkan nama penerima yang tampil sebelum membayar.
2. Setelah membayar, donatur kembali ke tautan pesanan dan melaporkan referensi/RRN serta tanggal dan waktu WIB dari detail transaksi. Tidak perlu mengunggah gambar yang berisi rekening, PIN, atau OTP. Status laporan **menunggu verifikasi**, bukan pembayaran berhasil.
3. Pengurus yang memiliki peran **Administrator** di Sanity membuka Studio → Konfirmasi QRIS Manual. Cocokkan laporan dengan **transaksi sukses yang benar-benar masuk** dalam riwayat GoPay Merchant (nama merchant, nominal, waktu dan RRN yang sama), kemudian gunakan aksi **Verifikasi QRIS manual**. Masukkan RRN dari riwayat merchant dan nilai transaksi. Satu referensi hanya dapat mengonfirmasi satu donasi; invoice, total program dan ujrah fundraiser yang disetujui diperbarui dalam satu transaksi atomik. Jika RRN tidak cocok, minta perbaikan laporan; jangan meminta donor membayar kembali. Sanity adalah sumber pencatatan untuk transaksi manual; Google Sheets dan kuitansi WhatsApp tidak dikirim otomatis pada jalur ini dan dapat ditindaklanjuti pengurus. Bukti konfirmasi tersedia pada halaman status donatur.
4. Konfirmasi transaksi lama Pakasir tidak diulang; data historis tetap dipertahankan. Jika ada dana lama yang terpotong, pengurus harus merekonsiliasi dengan riwayat penerimaan yang resmi.

Gunakan proyek dan dataset yang tepat di Studio. Jalur pembayaran memerlukan server-only `SANITY_API_WRITE_TOKEN`; jangan pernah memasukkannya ke konfigurasi browser atau kode sumber. Preview yang menunjuk dataset production tidak menerima pesanan atau laporan baru; verifikasi di Studio Preview juga dinonaktifkan. Jangan menguji dengan transaksi uang nyata atau data donatur produksi. Peran UI Administrator tidak menggantikan otorisasi Sanity: batasi izin tulis dataset ke pengurus berwenang.

Pengujian lokal: `npm run test:manual`, `npx tsc --noEmit`, `npm run lint`, `npm run build`. Gunakan fixture/mock dan dataset uji terisolasi jika ingin mengetes alur lengkap. Tidak diperlukan kredensial Pakasir.
