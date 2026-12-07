'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getSession } from '../../../lib/session';
import ComplaintDetailView from '../../../components/ComplaintDetailView';

export default function CustomerComplaintDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (session?.user?.role !== 'customer') {
      router.push('/login');
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) return null;

  return (
    <main className="min-h-screen bg-[#f7f5ef] p-6 md:p-12">
      <ComplaintDetailView
        complaintId={id}
        role="customer"
        backHref="/complaints"
        backLabel="Back to my complaints"
      />
    </main>
  );
}
