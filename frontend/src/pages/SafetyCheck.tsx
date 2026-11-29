import { ShieldCheck, AlertTriangle, CheckCircle2, XCircle, HelpCircle, Info } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { checkSafety } from '@/api/service';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { LoadingState, ErrorState } from '@/components/States';
import { PageHeader, MockBanner } from '@/components/PageHeader';
import type { SafetyResult, SafetyScreening } from '@/types';

const resultConfig: Record<SafetyResult, { tone: 'green' | 'amber' | 'red' | 'slate'; icon: typeof CheckCircle2 }> = {
  Approved: { tone: 'green', icon: CheckCircle2 },
  Conditional: { tone: 'amber', icon: AlertTriangle },
  Blocked: { tone: 'red', icon: XCircle },
  'Review Required': { tone: 'slate', icon: HelpCircle },
};

export function SafetyCheck() {
  const { data, loading, error, refetch } = useAsync(() => checkSafety());

  if (loading) return <LoadingState label="Running safety screening…" />;
  if (error || !data) return <ErrorState message={error ?? 'No data'} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Load Safety Check"
        description="Preliminary cargo compatibility and dangerous-goods screening."
        icon={<ShieldCheck className="h-5 w-5" />}
        actions={<MockBanner />}
      />

      <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          This screening is preliminary and automated. It does <strong>not</strong> replace official dangerous-goods regulations (ADR/IMDG/IATA) or review by a qualified transport safety officer. Unknown cargo types are treated as unsafe until reviewed.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {data.map((screening) => (
          <SafetyCard key={screening.groupId} screening={screening} />
        ))}
      </div>
    </div>
  );
}

function SafetyCard({ screening }: { screening: SafetyScreening }) {
  const cfg = resultConfig[screening.result];
  const Icon = cfg.icon;
  return (
    <Card>
      <CardHeader
        title={`Group ${screening.groupId}`}
        subtitle={screening.shipmentIds.join(', ')}
        icon={<ShieldCheck className="h-5 w-5" />}
        action={<Badge tone={cfg.tone}><Icon className="h-3.5 w-3.5" /> {screening.result}</Badge>}
      />
      <CardBody className="space-y-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Screening result</p>
          <p className="mt-1 text-sm text-navy-800">{screening.reason}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Cargo categories</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {screening.cargoCategories.map((c) => <Badge key={c} tone="slate">{c}</Badge>)}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Shipment IDs</p>
            <p className="mt-1 text-sm text-navy-800">{screening.shipmentIds.join(', ')}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Handling concerns</p>
          <ul className="mt-1 space-y-1">
            {screening.handlingConcerns.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /> {c}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Required checks</p>
          <ul className="mt-1 space-y-1">
            {screening.requiredChecks.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-600" /> {c}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Suggested next action</p>
          <p className="mt-1 text-sm font-medium text-navy-800">{screening.suggestedAction}</p>
        </div>

        {screening.compatibilityMatrix && screening.compatibilityMatrix.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Compatibility matrix</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Cargo A</th>
                    <th className="px-3 py-2 font-medium">Cargo B</th>
                    <th className="px-3 py-2 font-medium">Compatible</th>
                    <th className="px-3 py-2 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {screening.compatibilityMatrix.map((row, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 text-slate-700">{row.cargoA}</td>
                      <td className="px-3 py-2 text-slate-700">{row.cargoB}</td>
                      <td className="px-3 py-2">
                        {row.compatible ? <Badge tone="green">Yes</Badge> : <Badge tone="red">No</Badge>}
                      </td>
                      <td className="px-3 py-2 text-slate-500">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
