import { Link, useLocation } from 'react-router-dom';
import { Card, CardBody } from '@/components/Card';
import { loadProfile } from '@/lib/profile';

/** Reminder shown on the merchant pages until a profile has been saved. Renders nothing (and no spacing) once it is. */
export function ProfileNudge() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/merchant/profile') || loadProfile()) return null;
  return (
    <div className="mb-6">
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-sm font-semibold text-navy-800">Complete your profile</p>
            <p className="text-sm text-slate-500">Add your name, phone, email and business details so transporters know who you are.</p>
          </div>
          <Link
            to="/merchant/profile"
            className="ml-auto inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Go to Profile
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
