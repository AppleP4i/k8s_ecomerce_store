import { useNotifications } from '@/hooks/useNotifications';
import NotificationTable from '@/components/notification/NotificationTable';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorAlert from '@/components/ui/ErrorAlert';
import EmptyState from '@/components/ui/EmptyState';

export default function NotificationListPage() {
  const { data: notifications, isLoading, error } = useNotifications();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
      <div className="mt-6">
        {isLoading && <LoadingSpinner />}
        {error && <ErrorAlert message="Failed to load notifications" />}
        {notifications && notifications.length === 0 && <EmptyState title="No notifications" message="No notifications yet." />}
        {notifications && notifications.length > 0 && <NotificationTable notifications={notifications} />}
      </div>
    </div>
  );
}
