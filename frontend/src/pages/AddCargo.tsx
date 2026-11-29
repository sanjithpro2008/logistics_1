import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackagePlus } from 'lucide-react';
import { Card, CardBody } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { AddCargoForm } from '@/components/AddCargoForm';
import { profileBusinessName } from '@/lib/profile';
import { markPosted } from '@/lib/portal';

export function AddCargo() {
  const [added, setAdded] = useState(false);
  // Changing the key gives a fresh, empty form after each successful add.
  const [formKey, setFormKey] = useState(0);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Add cargo"
        description="Add your cargo so a transporter can carry it. Transporters bid for one day, and you see the lowest bid in My cargo."
        icon={<PackagePlus className="h-5 w-5" />}
      />

      {added && (
        <p className="rounded-lg bg-success-50 px-4 py-3 text-sm text-success-700 ring-1 ring-inset ring-success-200">
          Cargo added. Transporters can bid on it for the next 24 hours.
          <Link to="/merchant" className="ml-2 underline">Open My cargo</Link>
        </p>
      )}

      <Card>
        <CardBody>
          <AddCargoForm
            key={formKey}
            defaultBusinessName={profileBusinessName()}
            onCreated={(shipment) => {
              if (shipment) markPosted(shipment.id);
              setAdded(true);
              setFormKey((k) => k + 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
