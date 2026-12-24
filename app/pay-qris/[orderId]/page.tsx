import { redirect } from 'next/navigation';

export default async function PayQrisPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  redirect(`/payment?order_id=${encodeURIComponent(orderId)}`);
}
