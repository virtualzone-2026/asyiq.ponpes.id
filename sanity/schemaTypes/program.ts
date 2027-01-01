// schemas/program.ts
import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'program',
  title: 'Program Donasi',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Judul Campaign',
      type: 'string',
      validation: (Rule) => Rule.required().error('Judul wajib diisi'),
    }),
    defineField({
      name: 'slug',
      title: 'Slug (URL)',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required().error('Slug wajib digenerate'),
    }),
    defineField({
      name: 'category',
      title: 'Kategori',
      type: 'string',
      options: {
        // ===================================================================
        // 🚀 FIXED VALUE: Menggunakan format reguler agar langsung sinkron dengan frontend Anda
        // ===================================================================
        list: [
          { title: 'Kemanusiaan', value: 'Kemanusiaan' },
          { title: 'Pendidikan', value: 'Pendidikan' },
          { title: 'Kesehatan', value: 'Kesehatan' },
          { title: 'Infrastruktur', value: 'Infrastruktur' },
          { title: 'Zakat', value: 'Zakat' },
          { title: 'Infak / Sedekah', value: 'Infak' },
          { title: 'Wakaf', value: 'Wakaf' },
        ],
      },
      initialValue: 'Kemanusiaan',
    }),
    defineField({
      name: 'image',
      title: 'Foto / Cover Utama',
      type: 'image',
      options: {
        hotspot: true,
      },
      validation: (Rule) => Rule.required().error('Foto wajib diunggah'),
    }),
    defineField({
      name: 'collectedRaw',
      title: 'Nominal Terkumpul (Donasi Terverifikasi)',
      type: 'number',
      initialValue: 0,
      readOnly: true, 
      description: 'Field ini terkunci otomatis. Angka bertambah setelah pengurus memverifikasi pembayaran.',
    }),
    defineField({
      name: 'targetAmount',
      title: 'Target Donasi (Rupiah)',
      type: 'number',
      initialValue: 50000000,
      description: 'Contoh: 50000000 untuk target Rp 50 Juta.',
    }),
    defineField({
      name: 'description',
      title: 'Cerita / Deskripsi Lengkap',
      type: 'array',
      of: [{ type: 'block' }],
      description: 'Tulis narasi lengkap atau cerita edukasi program di sini.',
    }),
    defineField({
      name: 'donors',
      title: 'Daftar Donatur Terverifikasi',
      type: 'array',
      readOnly: true, 
      description: 'List riwayat nama hamba allah dan donatur setelah pembayaran terverifikasi.',
      of: [
        {
          type: 'object',
          title: 'Detail Donatur',
          fields: [
            { name: 'name', type: 'string', title: 'Nama Donatur' },
            { name: 'amount', type: 'number', title: 'Nominal Donasi' },
            { name: 'date', type: 'string', title: 'Tanggal Donasi' },
          ],
        },
      ],
    }),
  ],
});