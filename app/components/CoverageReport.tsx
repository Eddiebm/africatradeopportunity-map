import {
  coverageFieldLabel,
  type CoverageReport as CoverageReportModel,
} from "../../lib/intelligence/coverage";

export default function CoverageReport({
  report,
  className = "report-section coverage-report",
}: {
  report: CoverageReportModel;
  className?: string;
}) {
  return (
    <section className={className} id="coverage">
      <p>COVERAGE</p>
      <h2>What we have for this selection — and the holes</h2>
      <ul>
        {report.rows.map((row) => (
          <li key={row.field} className={row.status}>
            <b>
              {coverageFieldLabel(row.field)} · {row.status}
            </b>
            <span>{row.detail}</span>
          </li>
        ))}
      </ul>
      <p className="report-note">{report.willNotInvent}</p>
    </section>
  );
}
