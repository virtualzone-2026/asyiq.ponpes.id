import { defineType, defineField } from 'sanity';
export default defineType({
  name:'manualPaymentClaim',title:'Kunci Referensi QRIS',type:'document',readOnly:true,
  fields:[
    defineField({name:'orderId',title:'Nomor pesanan',type:'string',readOnly:true}),
    defineField({name:'verifiedAt',title:'Diverifikasi pada',type:'datetime',readOnly:true}),
  ],
});
