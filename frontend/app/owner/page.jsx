import OwnerInbox from '@/components/OwnerInbox';

export const metadata = {
  title: 'Your messages',
  robots: { index: false, follow: false },
};

export default function OwnerPage() {
  return <OwnerInbox />;
}
