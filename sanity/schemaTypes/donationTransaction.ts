import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'donationTransaction',
  title: 'Donation Transaction',
  type: 'document',

  fields: [
    defineField({name:'paymentProvider',title:'Penyedia pembayaran',type:'string',readOnly:true}),
    defineField({name:'programName',title:'Nama program asal',type:'string',readOnly:true}),
    defineField({name:'manualNeedsCorrection',title:'Perlu perbaikan laporan',type:'boolean',readOnly:true}),
    defineField({name:'manualCorrectionAt',title:'Laporan dikembalikan pada',type:'datetime',readOnly:true}),
    defineField({name:'programId',title:'ID program asal',type:'string',readOnly:true,hidden:true}),
    defineField({name:'manualReportedAt',title:'Konfirmasi dilaporkan pada',type:'datetime',readOnly:true}),
    defineField({name:'manualPaidAt',title:'Waktu bayar menurut donatur',type:'datetime',readOnly:true}),
    defineField({name:'manualReferenceSuffix',title:'Empat karakter akhir referensi/RRN',type:'string',readOnly:true}),
    defineField({name:'manualReferenceHash',title:'Hash referensi',type:'string',readOnly:true,hidden:true}),
    defineField({name:'manualVerifiedAt',title:'Waktu verifikasi pengurus',type:'datetime',readOnly:true}),
    defineField({name:'manualVerifiedBy',title:'ID pengurus yang memverifikasi',type:'string',readOnly:true}),
    defineField({name:'manualFundraiserStatus',title:'Pencatatan fundraiser',type:'string',readOnly:true}),
    defineField({name:'manualFundraiserId',title:'ID fundraiser saat verifikasi',type:'string',readOnly:true,hidden:true}),
    defineField({name:'manualCommissionRate',title:'Tarif komisi saat verifikasi (desimal)',type:'number',readOnly:true}),
    defineField({name:'manualCommissionAmount',title:'Komisi yang dicatat saat verifikasi (Rp)',type:'number',readOnly:true}),
    defineField({name:'sheetSyncStatus',title:'Status pencatatan Sheet',type:'string',readOnly:true}),
    defineField({name:'whatsappReceiptStatus',title:'Status kuitansi WhatsApp',type:'string',readOnly:true}),

    // ============================================================
    // IDENTITAS TRANSAKSI PAKASIR
    // ============================================================

    defineField({
      name: 'txnId',
      title: 'Pakasir Transaction ID',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'orderId',
      title: 'Order ID / Invoice',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'pakasirProject',
      title: 'Pakasir Project',
      type: 'string',
      readOnly: true,
    }),

    // ============================================================
    // DATA DONATUR
    // ============================================================

    defineField({
      name: 'donorName',
      title: 'Nama Donatur',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'donorPhone',
      title: 'Nomor WhatsApp Donatur',
      type: 'string',
      readOnly: true,
    }),

    // ============================================================
    // TARGET PROGRAM
    // ============================================================

    defineField({
      name: 'slug',
      title: 'Target Program Slug',
      type: 'string',
      readOnly: true,
    }),

    // ============================================================
    // NOMINAL TRANSAKSI
    // ============================================================

    defineField({
      name: 'amount',
      title: 'Nominal Donasi',
      type: 'number',
      readOnly: true,
    }),

    defineField({
      name: 'fee',
      title: 'Fee Pakasir',
      type: 'number',
      readOnly: true,
    }),

    defineField({
      name: 'totalAmount',
      title: 'Total Pembayaran',
      type: 'number',
      readOnly: true,
    }),

    // ============================================================
    // METODE PEMBAYARAN
    // ============================================================

    defineField({
      name: 'paymentMethod',
      title: 'Metode Pembayaran',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'paymentUrl',
      title: 'URL Pembayaran Pakasir',
      type: 'url',
      readOnly: true,
    }),

    defineField({
      name: 'gatewayPaymentUrl',
      title: 'Gateway Payment URL',
      type: 'url',
      readOnly: true,
    }),

    defineField({
      name: 'paymentNumber',
      title: 'Nomor Pembayaran',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'qrString',
      title: 'QRIS String',
      type: 'text',
      readOnly: true,
      hidden: true,
    }),

    defineField({
      name: 'vaNumber',
      title: 'Nomor Virtual Account',
      type: 'string',
      readOnly: true,
    }),

    // ============================================================
    // MASA BERLAKU PEMBAYARAN
    // ============================================================

    defineField({
      name: 'expiredAt',
      title: 'Pembayaran Kedaluwarsa',
      type: 'datetime',
      readOnly: true,
    }),

    defineField({
      name: 'isSandbox',
      title: 'Sandbox',
      type: 'boolean',
      readOnly: true,
    }),

    // ============================================================
    // STATUS PEMBAYARAN & DIAGNOSIS
    // ============================================================

    defineField({
      name: 'status',
      title: 'Status Pembayaran',
      type: 'string',
      readOnly: true,
      options: {
        list: [
          { title: 'Pending', value: 'pending' },
          { title: 'Success', value: 'success' },
          { title: 'Failed', value: 'failed' },
        ],
        layout: 'dropdown',
      },
      initialValue: 'pending',
    }),

    defineField({
      name: 'gatewayStatus',
      title: 'Status Gateway Pakasir',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'creationStatus',
      title: 'Status Pembuatan',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'gatewayHttpStatus',
      title: 'HTTP Status Gateway',
      type: 'number',
      readOnly: true,
    }),

    defineField({
      name: 'checkoutErrorCode',
      title: 'Kode Error Checkout',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'checkoutErrorStage',
      title: 'Tahap Error Checkout',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'gatewayErrorMessage',
      title: 'Pesan Error Gateway',
      type: 'text',
      readOnly: true,
    }),

    // ============================================================
    // WAKTU & INFORMASI SITUS
    // ============================================================

    defineField({
      name: 'createdAt',
      title: 'Waktu Transaksi',
      type: 'datetime',
      readOnly: true,
    }),

    defineField({
      name: 'createdAtWib',
      title: 'Waktu Transaksi (WIB)',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'completedAt',
      title: 'Waktu Pembayaran Berhasil',
      type: 'datetime',
      readOnly: true,
    }),

    defineField({
      name: 'paidAt',
      title: 'Waktu Dibayar',
      type: 'datetime',
      readOnly: true,
    }),

    defineField({
      name: 'siteName',
      title: 'Nama Situs',
      type: 'string',
      readOnly: true,
    }),

    defineField({
      name: 'siteUrl',
      title: 'URL Situs',
      type: 'url',
      readOnly: true,
    }),

    // ============================================================
    // FUNDRAISER / RELAWAN
    // ============================================================

    defineField({
      name: 'fundraiserPhone',
      title: 'Nomor WhatsApp Fundraiser',
      type: 'string',
      readOnly: true,
    }),
  ],

  // ================================================================
  // PREVIEW DI SANITY STUDIO
  // ================================================================

  preview: {
    select: {
      title: 'donorName',
      orderId: 'orderId',
      amount: 'amount',
      status: 'status',
      paymentMethod: 'paymentMethod',
      txnId: 'txnId',
      manualReportedAt: 'manualReportedAt',
    },

    prepare({ title, orderId, amount, status, paymentMethod, manualReportedAt }) {
      const formattedAmount =
        typeof amount === 'number'
          ? new Intl.NumberFormat('id-ID').format(amount)
          : '-';

      return {
        title: title || 'Hamba Allah',
        subtitle:
          `${orderId || '-'} • Rp ${formattedAmount} • ` +
          `${paymentMethod || '-'} • ${status === 'pending' && manualReportedAt ? 'menunggu verifikasi' : status || 'pending'}`,
        media: undefined,
      };
    },
  },
});