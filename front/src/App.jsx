import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  ClipboardList,
  FileImage,
  Filter,
  Link2,
  Loader2,
  Search,
  ShieldAlert,
} from "lucide-react";

const CLAIMS_URL = "/api/claims";
const FRAUD_INDEX_URL = "/api/fraud-index";
const PAGE_SIZE = 80;

const riskRank = {
  VERY_HIGH: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const riskLabels = {
  VERY_HIGH: "Very high",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

const attachmentLabels = {
  RECIEPT_PAYMENT: "Payment receipt",
  FACTOR: "Invoice",
  PRESCRIPTION: "Prescription",
  LABRATORY_RESULT: "Lab result",
  IMAGE: "Image",
  GLASS_PACKET_IMG: "Glasses package",
  PATHOLOGY_REPORT: "Pathology",
  DONE_SERVCE_REPORT: "Service report",
  OTHER_REPORT: "Other report",
  DURING_GRAPHY: "During graphy",
  PRE_RADIOGRAPHY: "Pre radiography",
  PRE_CONFIRMATION: "Pre confirmation",
  AFTER_RADIOGRAPHY: "After radiography",
  RADIOGRAPHY_RSULT: "Radiography result",
  AFTER_CONFIRMATION: "After confirmation",
  IMAGE_SINGLE_TOOTH: "Single tooth image",
  CONFIRMATION_COMMISS: "Commission confirmation",
  EAR_CANAL_IMG: "Ear canal",
  CLAIM_COVER: "Claim cover",
  SURGERY_REPORT: "Surgery report",
  ANESTHESIA_CERFCATE: "Anesthesia certificate",
  MEETING_DATE_LIST: "Meeting date list",
};

function formatMoney(value) {
  return new Intl.NumberFormat("en-US").format(Number(value || 0));
}

function attachmentList(claim) {
  return Object.entries(claim?.attachments || {}).flatMap(([group, files]) =>
    (files || []).map((file) => ({ group, ...file })),
  );
}

function claimSearchText(claim) {
  return [
    claim.claimid,
    claim.servicecaption,
    claim.servicegroupcaption,
    claim.insuredfullname,
    claim.insurednationalid,
    claim.prescriptiondate,
  ]
    .join(" ")
    .toLowerCase();
}

function getRisk(claim, fraudIndex) {
  return fraudIndex?.claims?.[claim.claimid] || null;
}

function sortClaims(claims, fraudIndex) {
  return [...claims].sort((a, b) => {
    const aRisk = getRisk(a, fraudIndex);
    const bRisk = getRisk(b, fraudIndex);
    const riskDelta =
      (riskRank[bRisk?.riskLevel] || 0) - (riskRank[aRisk?.riskLevel] || 0);
    if (riskDelta !== 0) return riskDelta;
    return (bRisk?.duplicateCount || 0) - (aRisk?.duplicateCount || 0);
  });
}

function Badge({ risk }) {
  if (!risk) {
    return (
      <span className="badge badge-clear">
        <BadgeCheck size={14} />
        No duplicate
      </span>
    );
  }

  return (
    <span className={`badge badge-risk ${risk.riskLevel?.toLowerCase()}`}>
      <ShieldAlert size={14} />
      {riskLabels[risk.riskLevel] || risk.riskLevel}
    </span>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`stat ${tone || ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ClaimCard({ claim, risk, active, onSelect }) {
  const files = attachmentList(claim);
  return (
    <button
      className={`claim-card ${active ? "active" : ""}`}
      onClick={onSelect}
    >
      <div className="card-topline">
        <span className="claim-id">#{claim.claimid}</span>
        <Badge risk={risk} />
      </div>
      <div className="claim-person">{claim.insuredfullname}</div>
      <div className="claim-meta">
        <span>{claim.servicecaption}</span>
        <span>{claim.prescriptiondate}</span>
      </div>
      <div className="claim-foot">
        <span>{formatMoney(claim.invoicecost)} IRR</span>
        <span>
          <FileImage size={14} />
          {files.length}
        </span>
      </div>
    </button>
  );
}

function AttachmentGroup({ title, files }) {
  return (
    <div className="attachment-group">
      <div className="attachment-heading">
        <strong>{attachmentLabels[title] || title}</strong>
        <span>{files.length}</span>
      </div>
      <div className="file-list">
        {files.map((file) => (
          <div className="file-row" key={`${title}-${file.path}`}>
            <FileImage size={16} />
            <div>
              <span>{file.name}</span>
              <small>{formatMoney(file.size)} bytes</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DuplicatePanel({ selected, risk, claimsById, onOpenClaim }) {
  if (!risk) {
    return (
      <section className="duplicate-panel empty-panel">
        <BadgeCheck size={30} />
        <h3>No duplicate attachment evidence</h3>
        <p>This claim is not listed in the duplicate attachment index.</p>
      </section>
    );
  }

  return (
    <section className="duplicate-panel">
      <div className="section-title">
        <div>
          <span>Duplicate evidence</span>
          <h3>{risk.duplicateCount} linked reports</h3>
        </div>
        <Badge risk={risk} />
      </div>

      <div className="risk-reason">
        {risk.riskReason || "Duplicate attachment match"}
      </div>

      <div className="duplicate-list">
        {risk.evidence.map((item) => {
          const claim = claimsById.get(item.claimid);
          return (
            <button
              className="duplicate-row"
              key={`${selected.claimid}-${item.claimid}-${item.otherFolderId}`}
              onClick={() => claim && onOpenClaim(claim.claimid)}
            >
              <div className="duplicate-main">
                <span>
                  <Link2 size={15} />#{item.claimid}
                </span>
                <strong>
                  {claim?.insuredfullname || "Claim not in data.json"}
                </strong>
                <small>{item.sharedImages} shared image(s)</small>
              </div>
              <div className="duplicate-tags">
                {item.otherAttachmentGroups.slice(0, 4).map((group) => (
                  <span key={group}>{attachmentLabels[group] || group}</span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DetailPanel({ claim, risk, claimsById, onOpenClaim }) {
  if (!claim) return null;
  const attachments = Object.entries(claim.attachments || {});

  return (
    <main className="detail-panel">
      <section className="detail-header">
        <div>
          <div className="eyebrow">Claim report</div>
          <h2>#{claim.claimid}</h2>
          <p>{claim.servicegroupcaption}</p>
        </div>
        <Badge risk={risk} />
      </section>

      <section className="field-grid">
        <div>
          <span>Insured full name</span>
          <strong>{claim.insuredfullname}</strong>
        </div>
        <div>
          <span>National id</span>
          <strong>{claim.insurednationalid}</strong>
        </div>
        <div>
          <span>Service</span>
          <strong>{claim.servicecaption}</strong>
        </div>
        <div>
          <span>Prescription date</span>
          <strong>{claim.prescriptiondate}</strong>
        </div>
        <div>
          <span>Invoice cost</span>
          <strong>{formatMoney(claim.invoicecost)} IRR</strong>
        </div>
        <div>
          <span>Attachments</span>
          <strong>{attachmentList(claim).length}</strong>
        </div>
      </section>

      <DuplicatePanel
        selected={claim}
        risk={risk}
        claimsById={claimsById}
        onOpenClaim={onOpenClaim}
      />

      <section className="attachments-panel">
        <div className="section-title">
          <div>
            <span>Report files</span>
            <h3>Attachments by type</h3>
          </div>
          <span className="attachment-total">
            {attachmentList(claim).length}
          </span>
        </div>
        <div className="attachment-grid">
          {attachments.map(([group, files]) => (
            <AttachmentGroup key={group} title={group} files={files} />
          ))}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [claims, setClaims] = useState([]);
  const [fraudIndex, setFraudIndex] = useState(null);
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [riskOnly, setRiskOnly] = useState(true);
  const [notRiskyOnly, setNotRiskyOnly] = useState(true);
  const [service, setService] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [status, setStatus] = useState("Loading claim reports...");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [claimsResponse, fraudResponse] = await Promise.all([
          fetch(CLAIMS_URL),
          fetch(FRAUD_INDEX_URL),
        ]);
        if (!claimsResponse.ok || !fraudResponse.ok) {
          throw new Error(
            "Could not load data files. Run the page through a local server.",
          );
        }
        const [claimsData, fraudData] = await Promise.all([
          claimsResponse.json(),
          fraudResponse.json(),
        ]);
        if (cancelled) return;
        setClaims(claimsData);
        setFraudIndex(fraudData);
        const firstRisk =
          claimsData.find((claim) => fraudData.claims?.[claim.claimid]) ||
          claimsData[0];
        setSelectedId(firstRisk?.claimid || "");
        setStatus("");
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message);
          setStatus("");
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const claimsById = useMemo(
    () => new Map(claims.map((claim) => [claim.claimid, claim])),
    [claims],
  );

  const services = useMemo(
    () => [
      "all",
      ...Array.from(
        new Set(claims.map((claim) => claim.servicecaption)),
      ).sort(),
    ],
    [claims],
  );

  const sortedClaims = useMemo(
    () => (fraudIndex ? sortClaims(claims, fraudIndex) : claims),
    [claims, fraudIndex],
  );

  const filteredClaims = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return sortedClaims.filter((claim) => {
      const risk = getRisk(claim, fraudIndex);
      if (riskOnly && !risk) return false;
      if (notRiskyOnly && risk) return false;
      if (service !== "all" && claim.servicecaption !== service) return false;
      if (normalizedQuery && !claimSearchText(claim).includes(normalizedQuery))
        return false;
      return true;
    });
  }, [fraudIndex, query, riskOnly, service, sortedClaims]);

  const selectedClaim =
    claimsById.get(selectedId) || filteredClaims[0] || claims[0];
  const selectedRisk = selectedClaim
    ? getRisk(selectedClaim, fraudIndex)
    : null;
  const visibleClaims = filteredClaims.slice(0, visibleCount);
  const suspiciousCount = fraudIndex?.summary?.suspiciousClaimCount || 0;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, riskOnly, service]);

  function openClaim(claimId) {
    setSelectedId(claimId);
    const element = document.querySelector(".app-shell");
    if (element && window.innerWidth < 980) {
      element.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (error) {
    return (
      <div className="load-screen">
        <AlertTriangle size={42} />
        <h1>Data could not load</h1>
        <p>{error}</p>
      </div>
    );
  }

  if (status) {
    return (
      <div className="load-screen">
        <Loader2 className="spin" size={42} />
        <h1>{status}</h1>
        <p>Reading data.json and duplicate attachment evidence.</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand-mark">
            <ClipboardList size={22} />
            Claim Fraud Review
          </div>
          <p>Single-page workspace for duplicate attachment investigation</p>
        </div>
        <div className="top-stats">
          <Stat label="Claims" value={formatMoney(claims.length)} />
          <Stat
            label="Suspicious"
            value={formatMoney(suspiciousCount)}
            tone="warn"
          />
          <Stat
            label="Duplicate pairs"
            value={formatMoney(fraudIndex?.summary?.duplicatePairCount || 0)}
          />
        </div>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div className="toolbar">
            <label className="search-box">
              <Search size={17} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search claim, name, national id"
              />
            </label>
            <div className="filter-row">
              <label className="select-box">
                <Filter size={16} />
                <select
                  value={service}
                  onChange={(event) => setService(event.target.value)}
                >
                  {services.map((item) => (
                    <option value={item} key={item}>
                      {item === "all" ? "All services" : item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={riskOnly}
                  onChange={(event) => setRiskOnly(event.target.checked)}
                />
                <span>Suspicious only</span>
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={notRiskyOnly}
                  onChange={(event) => setNotRiskyOnly(event.target.checked)}
                />
                <span>Not Suspicious only</span>
              </label>
            </div>
          </div>

          <div className="result-count">
            {formatMoney(filteredClaims.length)} reports
          </div>

          <div className="claim-list">
            {visibleClaims.map((claim) => (
              <ClaimCard
                key={claim.claimid}
                claim={claim}
                risk={getRisk(claim, fraudIndex)}
                active={selectedClaim?.claimid === claim.claimid}
                onSelect={() => openClaim(claim.claimid)}
              />
            ))}
          </div>

          {visibleCount < filteredClaims.length && (
            <button
              className="load-more"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              Load more
            </button>
          )}
        </aside>

        <DetailPanel
          claim={selectedClaim}
          risk={selectedRisk}
          claimsById={claimsById}
          onOpenClaim={openClaim}
        />
      </section>
    </div>
  );
}
