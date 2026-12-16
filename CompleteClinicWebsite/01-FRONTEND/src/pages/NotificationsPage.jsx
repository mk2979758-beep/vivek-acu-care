import { Bell } from 'lucide-react';
import { useContent } from '../content.jsx';
import { EmptyState, NotificationNote, PageHead } from '../components.jsx';
import { usePageTitle } from '../usePageTitle.js';

export default function NotificationsPage() {
  usePageTitle('Notifications');
  const { data } = useContent();
  const notifications = data.notifications;

  return (
    <div className="page">
      <PageHead
        eyebrow="Stay Updated"
        title="Notifications"
        description="Clinic updates, schedule changes and important notices. Expired notifications are removed from this page automatically."
      />
      <section className="section page-section">
        {notifications.length > 0 ? (
          <div className="notice-list">
            {notifications.map((item) => (
              <NotificationNote key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Bell} title="No active notifications">
            <p>There are no clinic notices right now. Please check back later for updates.</p>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
