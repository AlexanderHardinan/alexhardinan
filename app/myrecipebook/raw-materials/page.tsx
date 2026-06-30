'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type BaseUom = 'gm' | 'ml' | 'pc';
type PurchaseUom = 'kg' | 'gm' | 'l' | 'ml' | 'bottle' | 'case' | 'box' | 'pack' | 'pc';

type RawMaterial = {
  id: string;
  code: string;
  name: string;
  category: string;
  brand: string;
  supplier: string;
  supplierContact: string;
  sku: string;
  purchaseUom: PurchaseUom;
  purchaseQty: number;
  purchasePrice: number;
  conversionQty: number;
  baseUom: BaseUom;
  unitCost: number;
  status: 'Active' | 'Inactive';
  notes: string;
  updatedAt: number;
};

const STORAGE_KEY = 'myrecipebook:raw-materials:v1';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function money(value: number) {
  return `₱${value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function createCode() {
  return `RM-${Date.now().toString().slice(-6)}`;
}

function calculateUnitCost(purchasePrice: number, conversionQty: number) {
  if (!purchasePrice || !conversionQty) return 0;
  return purchasePrice / conversionQty;
}

function escapeHtml(input: string) {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function emptyMaterial(): RawMaterial {
  return {
    id: uid(),
    code: createCode(),
    name: '',
    category: '',
    brand: '',
    supplier: '',
    supplierContact: '',
    sku: '',
    purchaseUom: 'kg',
    purchaseQty: 0,
    purchasePrice: 0,
    conversionQty: 0,
    baseUom: 'gm',
    unitCost: 0,
    status: 'Active',
    notes: '',
    updatedAt: Date.now(),
  };
}

export default function RawMaterialsPage() {
  const router = useRouter();
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [draft, setDraft] = useState<RawMaterial>(emptyMaterial());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
      const parsed: RawMaterial[] = JSON.parse(raw);
      if (Array.isArray(parsed)) setMaterials(parsed);
    } catch {
      setMaterials([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(materials));
  }, [materials]);

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return materials;

    return materials.filter((item) =>
      [
        item.code,
        item.name,
        item.category,
        item.brand,
        item.supplier,
        item.supplierContact,
        item.sku,
        item.baseUom,
        item.purchaseUom,
        item.status,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [materials, search]);

  const activeCount = useMemo(
    () => materials.filter((item) => item.status === 'Active').length,
    [materials],
  );

  const inactiveCount = useMemo(
    () => materials.filter((item) => item.status === 'Inactive').length,
    [materials],
  );

  const averageUnitCost = useMemo(() => {
    if (!materials.length) return 0;
    return materials.reduce((sum, item) => sum + item.unitCost, 0) / materials.length;
  }, [materials]);

  function updateDraft<K extends keyof RawMaterial>(key: K, value: RawMaterial[K]) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };

      const purchasePrice = Number(next.purchasePrice) || 0;
      const conversionQty = Number(next.conversionQty) || 0;

      return {
        ...next,
        unitCost: calculateUnitCost(purchasePrice, conversionQty),
        updatedAt: Date.now(),
      };
    });
  }

  function resetForm() {
    setDraft(emptyMaterial());
    setEditingId(null);
  }

  function saveMaterial() {
    if (!draft.name.trim()) {
      alert('Product name is required.');
      return;
    }

    if (!draft.category.trim()) {
      alert('Product category is required.');
      return;
    }

    if (!draft.baseUom) {
      alert('Base UOM is required.');
      return;
    }

    if (!draft.conversionQty || draft.conversionQty <= 0) {
      alert('Conversion quantity must be greater than zero.');
      return;
    }

    const cleaned: RawMaterial = {
      ...draft,
      name: draft.name.trim(),
      category: draft.category.trim(),
      brand: draft.brand.trim(),
      supplier: draft.supplier.trim(),
      supplierContact: draft.supplierContact.trim(),
      sku: draft.sku.trim(),
      notes: draft.notes.trim(),
      purchaseQty: Number(draft.purchaseQty) || 0,
      purchasePrice: Number(draft.purchasePrice) || 0,
      conversionQty: Number(draft.conversionQty) || 0,
      unitCost: calculateUnitCost(Number(draft.purchasePrice) || 0, Number(draft.conversionQty) || 0),
      updatedAt: Date.now(),
    };

    if (editingId) {
      setMaterials((prev) =>
        prev.map((item) => (item.id === editingId ? { ...cleaned, id: editingId } : item)),
      );
    } else {
      setMaterials((prev) => [{ ...cleaned, id: uid(), code: cleaned.code || createCode() }, ...prev]);
    }

    resetForm();
  }

  function editMaterial(material: RawMaterial) {
    setDraft(material);
    setEditingId(material.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function duplicateMaterial(material: RawMaterial) {
    const copy: RawMaterial = {
      ...material,
      id: uid(),
      code: createCode(),
      name: `${material.name} Copy`,
      updatedAt: Date.now(),
    };

    setMaterials((prev) => [copy, ...prev]);
  }

  function deleteMaterial(id: string) {
    const material = materials.find((item) => item.id === id);
    if (!material) return;

    if (!confirm(`Delete raw material "${material.name}"?`)) return;

    setMaterials((prev) => prev.filter((item) => item.id !== id));

    if (editingId === id) resetForm();
  }

  function exportPdf() {
    const rows = filteredMaterials
      .map(
        (item) => `
          <tr>
            <td>
              <strong>${escapeHtml(item.name)}</strong><br />
              <small>${escapeHtml(item.code)}</small>
            </td>
            <td>${escapeHtml(item.category || '—')}</td>
            <td>
              ${escapeHtml(item.supplier || '—')}<br />
              <small>${escapeHtml(item.brand || item.sku || '—')}</small>
            </td>
            <td>${item.purchaseQty} ${item.purchaseUom}</td>
            <td>${money(item.purchasePrice)}</td>
            <td>${item.conversionQty} ${item.baseUom}</td>
            <td>${money(item.unitCost)} / ${item.baseUom}</td>
            <td>${item.status}</td>
          </tr>
        `,
      )
      .join('');

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Raw Materials Masterlist</title>
          <style>
            @page {
              size: A4 landscape;
              margin: 16mm;
            }

            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #171d1f;
              margin: 0;
              padding: 0;
            }

            header {
              border-bottom: 3px solid #d6a13a;
              padding-bottom: 14px;
              margin-bottom: 18px;
            }

            .eyebrow {
              color: #9b6a20;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 0.16em;
              text-transform: uppercase;
              margin: 0 0 6px;
            }

            h1 {
              margin: 0;
              font-size: 30px;
              letter-spacing: -0.04em;
            }

            .meta {
              margin-top: 8px;
              color: #555;
              font-size: 12px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 12px;
            }

            th {
              background: #f7efe1;
              color: #171d1f;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.08em;
            }

            th,
            td {
              border: 1px solid #ddd;
              padding: 9px;
              text-align: left;
              vertical-align: top;
              font-size: 11px;
            }

            td strong {
              font-size: 12px;
            }

            small {
              color: #666;
              font-size: 10px;
            }

            footer {
              position: fixed;
              left: 0;
              right: 0;
              bottom: 0;
              border-top: 1px solid #ddd;
              padding-top: 8px;
              color: #555;
              font-size: 10px;
              display: flex;
              justify-content: space-between;
              gap: 12px;
            }
          </style>
        </head>
        <body>
          <header>
            <p class="eyebrow">Recipe System</p>
            <h1>Raw Materials Masterlist</h1>
            <div class="meta">
              Generated by Chef Alex · ${new Date().toLocaleDateString('en-PH')} · ${filteredMaterials.length} item(s)
            </div>
          </header>

          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Purchase Qty</th>
                <th>Purchase Price</th>
                <th>Conversion</th>
                <th>Unit Cost</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows ||
                `<tr><td colspan="8" style="text-align:center;">No raw materials available.</td></tr>`
              }
            </tbody>
          </table>

          <footer>
            <span>Copyright © Chef Alex. Unauthorized duplication or distribution is prohibited.</span>
            <span>Raw Materials Masterlist</span>
          </footer>

          <script>
            window.print();
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=1200,height=900');
    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  return (
    <main className="raw-page">
      <section className="raw-hero">
        <div>
          <p className="raw-eyebrow">Recipe System</p>
          <h1>Raw Materials</h1>
          <p>Masterlist for product pricing, supplier details, and UOM costing.</p>
        </div>

        <div className="raw-hero-actions">
          <button type="button" className="raw-link" onClick={() => router.back()}>
            Back
          </button>
          <button type="button" className="raw-link" onClick={exportPdf}>
            Export PDF
          </button>
          <button type="button" className="raw-primary" onClick={resetForm}>
            New Product
          </button>
        </div>
      </section>

      <section className="raw-stats">
        <article>
          <span>Total Products</span>
          <strong>{materials.length}</strong>
        </article>
        <article>
          <span>Active</span>
          <strong>{activeCount}</strong>
        </article>
        <article>
          <span>Inactive</span>
          <strong>{inactiveCount}</strong>
        </article>
        <article>
          <span>Average Unit Cost</span>
          <strong>{money(averageUnitCost)}</strong>
        </article>
      </section>

      <section className="raw-form-card">
        <div className="raw-section-head">
          <div>
            <p className="raw-eyebrow">{editingId ? 'Edit Product' : 'Add Product'}</p>
            <h2>{editingId ? 'Update Raw Material' : 'New Raw Material'}</h2>
          </div>
        </div>

        <div className="raw-form-grid">
          <label>
            Product Code
            <input value={draft.code} onChange={(e) => updateDraft('code', e.target.value)} />
          </label>

          <label>
            Product Name
            <input value={draft.name} onChange={(e) => updateDraft('name', e.target.value)} />
          </label>

          <label>
            Product Category
            <input value={draft.category} onChange={(e) => updateDraft('category', e.target.value)} />
          </label>

          <label>
            Brand
            <input value={draft.brand} onChange={(e) => updateDraft('brand', e.target.value)} />
          </label>

          <label>
            Supplier
            <input value={draft.supplier} onChange={(e) => updateDraft('supplier', e.target.value)} />
          </label>

          <label>
            Supplier Contact
            <input
              value={draft.supplierContact}
              onChange={(e) => updateDraft('supplierContact', e.target.value)}
            />
          </label>

          <label>
            Barcode / SKU
            <input value={draft.sku} onChange={(e) => updateDraft('sku', e.target.value)} />
          </label>

          <label>
            Purchase UOM
            <select
              value={draft.purchaseUom}
              onChange={(e) => updateDraft('purchaseUom', e.target.value as PurchaseUom)}
            >
              <option value="kg">kg</option>
              <option value="gm">gm</option>
              <option value="l">l</option>
              <option value="ml">ml</option>
              <option value="bottle">bottle</option>
              <option value="case">case</option>
              <option value="box">box</option>
              <option value="pack">pack</option>
              <option value="pc">pc</option>
            </select>
          </label>

          <label>
            Purchase Quantity
            <input
              type="number"
              min={0}
              step="any"
              value={draft.purchaseQty}
              onChange={(e) => updateDraft('purchaseQty', Number(e.target.value))}
            />
          </label>

          <label>
            Purchase Price
            <input
              type="number"
              min={0}
              step="any"
              value={draft.purchasePrice}
              onChange={(e) => updateDraft('purchasePrice', Number(e.target.value))}
            />
          </label>

          <label>
            Conversion Quantity
            <input
              type="number"
              min={0}
              step="any"
              value={draft.conversionQty}
              onChange={(e) => updateDraft('conversionQty', Number(e.target.value))}
            />
          </label>

          <label>
            Base UOM
            <select value={draft.baseUom} onChange={(e) => updateDraft('baseUom', e.target.value as BaseUom)}>
              <option value="gm">gm</option>
              <option value="ml">ml</option>
              <option value="pc">pc</option>
            </select>
          </label>

          <label>
            Unit Cost
            <input value={`${money(draft.unitCost)} / ${draft.baseUom}`} readOnly />
          </label>

          <label>
            Status
            <select
              value={draft.status}
              onChange={(e) => updateDraft('status', e.target.value as RawMaterial['status'])}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>

          <label className="raw-span-2">
            Notes
            <textarea value={draft.notes} onChange={(e) => updateDraft('notes', e.target.value)} rows={4} />
          </label>
        </div>

        <div className="raw-actions">
          <button type="button" className="raw-primary" onClick={saveMaterial}>
            {editingId ? 'Save Changes' : 'Add Product'}
          </button>
          <button type="button" className="raw-secondary" onClick={resetForm}>
            Clear
          </button>
        </div>
      </section>

      <section className="raw-table-card">
        <div className="raw-section-head">
          <div>
            <p className="raw-eyebrow">Masterlist</p>
            <h2>Product Database</h2>
          </div>

          <input
            className="raw-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, category, supplier, SKU..."
          />
        </div>

        <div className="raw-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Purchase</th>
                <th>Unit Cost</th>
                <th>Base UOM</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <span>{item.code}</span>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <strong>{item.supplier || '—'}</strong>
                    <span>{item.brand || item.sku || '—'}</span>
                  </td>
                  <td>
                    {item.purchaseQty} {item.purchaseUom} / {money(item.purchasePrice)}
                  </td>
                  <td>{money(item.unitCost)}</td>
                  <td>{item.baseUom}</td>
                  <td>
                    <em className={item.status === 'Active' ? 'is-active' : 'is-inactive'}>
                      {item.status}
                    </em>
                  </td>
                  <td>
                    <div className="raw-row-actions">
                      <button type="button" onClick={() => editMaterial(item)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => duplicateMaterial(item)}>
                        Duplicate
                      </button>
                      <button type="button" onClick={() => deleteMaterial(item.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredMaterials.length === 0 && (
                <tr>
                  <td colSpan={8} className="raw-empty">
                    No raw materials found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <style jsx>{`
        .raw-page {
          width: min(1320px, calc(100% - 32px));
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .raw-hero,
        .raw-form-card,
        .raw-table-card,
        .raw-stats article {
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.78);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .raw-hero {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          align-items: flex-end;
          margin-bottom: 18px;
          padding: clamp(28px, 5vw, 56px);
          border-radius: 34px;
          background:
            radial-gradient(circle at 14% 12%, rgba(240, 185, 74, 0.18), transparent 34%),
            radial-gradient(circle at 84% 24%, rgba(255, 200, 90, 0.14), transparent 30%),
            rgba(255, 255, 255, 0.78);
        }

        .raw-eyebrow {
          margin: 0 0 10px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .raw-hero h1,
        .raw-section-head h2 {
          margin: 0;
          color: #171d1f;
          letter-spacing: -0.07em;
        }

        .raw-hero h1 {
          font-size: clamp(48px, 8vw, 112px);
          line-height: 0.86;
        }

        .raw-hero p:not(.raw-eyebrow) {
          max-width: 660px;
          margin: 18px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 15px;
          line-height: 1.7;
          font-weight: 650;
        }

        .raw-hero-actions,
        .raw-actions,
        .raw-row-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .raw-primary,
        .raw-secondary,
        .raw-link,
        .raw-row-actions button {
          min-height: 42px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid rgba(214, 161, 58, 0.22);
          cursor: pointer;
          text-decoration: none;
          font-size: 13px;
          font-weight: 900;
        }

        .raw-primary {
          color: #171d1f;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 12px 34px rgba(214, 161, 58, 0.22);
        }

        .raw-secondary,
        .raw-link,
        .raw-row-actions button {
          color: #171d1f;
          background: rgba(255, 255, 255, 0.78);
        }

        .raw-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .raw-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .raw-stats article {
          padding: 18px;
          border-radius: 22px;
        }

        .raw-stats span {
          display: block;
          margin-bottom: 8px;
          color: rgba(23, 29, 31, 0.62);
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .raw-stats strong {
          display: block;
          color: #171d1f;
          font-size: clamp(22px, 2.5vw, 34px);
          line-height: 1;
          font-weight: 950;
          letter-spacing: -0.05em;
        }

        .raw-form-card,
        .raw-table-card {
          padding: clamp(18px, 3vw, 30px);
          border-radius: 34px;
          margin-bottom: 18px;
        }

        .raw-section-head {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: flex-end;
          margin-bottom: 20px;
        }

        .raw-section-head h2 {
          font-size: clamp(32px, 4vw, 62px);
          line-height: 0.94;
        }

        .raw-form-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        label {
          display: grid;
          gap: 8px;
          color: rgba(23, 29, 31, 0.68);
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        input,
        select,
        textarea {
          width: 100%;
          border: 1px solid rgba(23, 29, 31, 0.14);
          border-radius: 14px;
          padding: 12px;
          color: #171d1f;
          background: rgba(255, 255, 255, 0.86);
          font-size: 14px;
          outline: none;
        }

        textarea {
          resize: vertical;
        }

        input:focus,
        select:focus,
        textarea:focus {
          border-color: rgba(214, 161, 58, 0.55);
          box-shadow: 0 0 0 4px rgba(214, 161, 58, 0.12);
        }

        .raw-span-2 {
          grid-column: span 2;
        }

        .raw-actions {
          margin-top: 18px;
        }

        .raw-search {
          max-width: 360px;
        }

        .raw-table-wrap {
          overflow-x: auto;
        }

        table {
          width: 100%;
          min-width: 980px;
          border-collapse: separate;
          border-spacing: 0 10px;
        }

        th {
          padding: 8px 12px;
          color: rgba(23, 29, 31, 0.56);
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.08em;
          text-align: left;
          text-transform: uppercase;
        }

        td {
          padding: 14px 12px;
          background: rgba(255, 255, 255, 0.72);
          border-top: 1px solid rgba(214, 161, 58, 0.12);
          border-bottom: 1px solid rgba(214, 161, 58, 0.12);
          color: rgba(23, 29, 31, 0.76);
          font-size: 13.5px;
          font-weight: 650;
          vertical-align: top;
        }

        td:first-child {
          border-left: 1px solid rgba(214, 161, 58, 0.12);
          border-radius: 18px 0 0 18px;
        }

        td:last-child {
          border-right: 1px solid rgba(214, 161, 58, 0.12);
          border-radius: 0 18px 18px 0;
        }

        td strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 900;
        }

        td span {
          display: block;
          margin-top: 4px;
          color: rgba(23, 29, 31, 0.52);
          font-size: 12px;
        }

        em {
          display: inline-flex;
          min-height: 28px;
          align-items: center;
          padding: 0 10px;
          border-radius: 999px;
          font-style: normal;
          font-size: 12px;
          font-weight: 900;
        }

        .is-active {
          color: #14532d;
          background: rgba(34, 197, 94, 0.12);
        }

        .is-inactive {
          color: #7f1d1d;
          background: rgba(239, 68, 68, 0.12);
        }

        .raw-empty {
          text-align: center;
          border-radius: 18px !important;
        }

        @media (max-width: 1040px) {
          .raw-stats,
          .raw-form-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .raw-span-2 {
            grid-column: span 2;
          }
        }

        @media (max-width: 720px) {
          .raw-page {
            width: min(100% - 24px, 1320px);
            padding-top: 96px;
          }

          .raw-hero,
          .raw-section-head {
            display: grid;
          }

          .raw-stats,
          .raw-form-grid {
            grid-template-columns: 1fr;
          }

          .raw-span-2 {
            grid-column: auto;
          }

          .raw-search {
            max-width: none;
          }
        }
      `}</style>
    </main>
  );
}