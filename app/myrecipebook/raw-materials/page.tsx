'use client';

import Link from 'next/link';
import type { CSSProperties, MouseEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from '../../../lib/myrecipebook-auth';

import { auth } from '../../../lib/myrecipebook-auth';
import {
  deleteRawMaterial,
  saveRawMaterial,
  subscribeRawMaterials,
} from '../../../lib/myrecipebook-data';

type BaseUom = 'gm' | 'ml' | 'pc';
type PurchaseUom =
  | 'kg'
  | 'gm'
  | 'l'
  | 'ml'
  | 'bottle'
  | 'case'
  | 'box'
  | 'pack'
  | 'pc';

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

type ActionToastVariant =
  | 'navigation'
  | 'export'
  | 'csv'
  | 'save'
  | 'action'
  | 'danger';

type ActionToast = {
  id: number;
  label: string;
  message: string;
  variant: ActionToastVariant;
};

type ClickBurst = {
  id: number;
  x: number;
  y: number;
};

const PAGE_SIZE = 10;

const STAFF_RECIPE_VIEWER_EMAIL =
  'forza.system101@gmail.com';

function isStaffRecipeViewerEmail(
  email: string | null | undefined,
) {
  return (
    email?.trim().toLowerCase() ===
    STAFF_RECIPE_VIEWER_EMAIL
  );
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function money(value: number) {
  return `MKD ${value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function createCode() {
  return `RM-${Date.now().toString().slice(-6)}`;
}

function calculateUnitCost(
  purchasePrice: number,
  conversionQty: number,
) {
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

function escapeCsvValue(value: unknown) {
  const text =
    value === null || value === undefined
      ? ''
      : String(value);

  return `"${text.replaceAll('"', '""')}"`;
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
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [draft, setDraft] = useState<RawMaterial>(emptyMaterial());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isDatabaseOpen, setIsDatabaseOpen] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [actionToast, setActionToast] =
    useState<ActionToast | null>(null);
  const [clickBurst, setClickBurst] =
    useState<ClickBurst | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    let unsubscribeMaterials: (() => void) | null = null;
    let active = true;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeMaterials) {
        unsubscribeMaterials();
        unsubscribeMaterials = null;
      }

      setMaterials([]);
      setAuthReady(true);

      if (!user) {
        setUserId(null);
        router.replace('/myrecipebook');
        return;
      }

      if (isStaffRecipeViewerEmail(user.email)) {
        setUserId(null);
        router.replace('/myrecipebook/recipes');
        return;
      }

      const authenticatedUid = user.uid;

      setUserId(authenticatedUid);

      void (async () => {
        try {
          if (
            !active ||
            auth.currentUser?.uid !== authenticatedUid
          ) {
            return;
          }

          unsubscribeMaterials =
            subscribeRawMaterials<RawMaterial>(
              authenticatedUid,
              (items) => {
                if (
                  !active ||
                  auth.currentUser?.uid !== authenticatedUid
                ) {
                  return;
                }

                const sortedItems = [...items].sort(
                  (a, b) =>
                    (Number(b.updatedAt) || 0) -
                    (Number(a.updatedAt) || 0),
                );

                setMaterials(sortedItems);
              },
              (error) => {
                console.error(
                  'Raw Materials realtime subscription failed:',
                  error,
                );

                if (
                  active &&
                  auth.currentUser?.uid ===
                    authenticatedUid
                ) {
                  alert(
                    'Unable to load your Raw Materials from the database. Please check your connection and database permissions.',
                  );
                }
              },
            );
        } catch (error) {
          console.error(
            'Recipe Book migration failed:',
            error,
          );

          if (
            active &&
            auth.currentUser?.uid === authenticatedUid
          ) {
            alert(
              'Unable to prepare your existing Recipe Book data for this account. Your browser data has not been deleted or changed.',
            );
          }
        }
      })();
    });

    return () => {
      active = false;

      if (unsubscribeMaterials) {
        unsubscribeMaterials();
      }

      unsubscribeAuth();
    };
  }, [router]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }

      if (burstTimerRef.current) {
        window.clearTimeout(burstTimerRef.current);
      }

      if (actionTimerRef.current) {
        window.clearTimeout(actionTimerRef.current);
      }
    };
  }, []);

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

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMaterials.length / PAGE_SIZE),
  );

  const paginatedMaterials = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filteredMaterials.slice(
      start,
      start + PAGE_SIZE,
    );
  }, [filteredMaterials, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const activeCount = useMemo(
    () =>
      materials.filter(
        (item) => item.status === 'Active',
      ).length,
    [materials],
  );

  const inactiveCount = useMemo(
    () =>
      materials.filter(
        (item) => item.status === 'Inactive',
      ).length,
    [materials],
  );

  const averageUnitCost = useMemo(() => {
    if (!materials.length) return 0;

    return (
      materials.reduce(
        (sum, item) => sum + item.unitCost,
        0,
      ) / materials.length
    );
  }, [materials]);

  function getPointerPosition(
    event: MouseEvent<HTMLElement>,
  ) {
    const rect =
      event.currentTarget.getBoundingClientRect();

    return {
      x:
        event.clientX ||
        rect.left + rect.width / 2,
      y:
        event.clientY ||
        rect.top + rect.height / 2,
    };
  }

  function getToastMessage(
    variant: ActionToastVariant,
  ) {
    if (variant === 'navigation') {
      return 'Opening dashboard...';
    }

    if (variant === 'export') {
      return 'Preparing your PDF report...';
    }

    if (variant === 'csv') {
      return 'Preparing your CSV export...';
    }

    if (variant === 'save') {
      return 'Saving raw material record...';
    }

    if (variant === 'danger') {
      return 'Action selected. Please confirm if prompted.';
    }

    return 'Action confirmed.';
  }

  function triggerClickFeedback(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant = 'action',
  ) {
    const { x, y } = getPointerPosition(event);
    const id = Date.now();

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    if (burstTimerRef.current) {
      window.clearTimeout(burstTimerRef.current);
    }

    setClickBurst({ id, x, y });
    setActionToast({
      id,
      label,
      variant,
      message: getToastMessage(variant),
    });

    burstTimerRef.current = window.setTimeout(() => {
      setClickBurst((current) =>
        current?.id === id ? null : current,
      );
    }, 980);

    toastTimerRef.current = window.setTimeout(() => {
      setActionToast((current) =>
        current?.id === id ? null : current,
      );
    }, 1550);
  }

  function runAnimatedAction(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant,
    action: () => void,
    delay = 320,
  ) {
    triggerClickFeedback(
      event,
      label,
      variant,
    );

    if (actionTimerRef.current) {
      window.clearTimeout(actionTimerRef.current);
    }

    actionTimerRef.current = window.setTimeout(() => {
      action();
    }, delay);
  }

  function openAnimatedLink(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string,
  ) {
    event.preventDefault();

    runAnimatedAction(
      event,
      label,
      'navigation',
      () => router.push(href),
      520,
    );
  }

  function updateDraft<K extends keyof RawMaterial>(
    key: K,
    value: RawMaterial[K],
  ) {
    setDraft((prev) => {
      const next = {
        ...prev,
        [key]: value,
      };

      const purchasePrice =
        Number(next.purchasePrice) || 0;

      const conversionQty =
        Number(next.conversionQty) || 0;

      return {
        ...next,
        unitCost: calculateUnitCost(
          purchasePrice,
          conversionQty,
        ),
        updatedAt: Date.now(),
      };
    });
  }

  function resetForm() {
    document.querySelectorAll<HTMLDetailsElement>('[data-mrb-editor="raw"]').forEach(el => { el.open = true; });
    setDraft(emptyMaterial());
    setEditingId(null);
  }

  async function saveMaterial() {
    if (!userId) {
      alert(
        'Please sign in to your Google account before saving a Raw Material.',
      );
      return;
    }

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

    if (
      !draft.conversionQty ||
      draft.conversionQty <= 0
    ) {
      alert(
        'Conversion quantity must be greater than zero.',
      );
      return;
    }

    const cleaned: RawMaterial = {
      ...draft,
      name: draft.name.trim(),
      category: draft.category.trim(),
      brand: draft.brand.trim(),
      supplier: draft.supplier.trim(),
      supplierContact:
        draft.supplierContact.trim(),
      sku: draft.sku.trim(),
      notes: draft.notes.trim(),
      purchaseQty:
        Number(draft.purchaseQty) || 0,
      purchasePrice:
        Number(draft.purchasePrice) || 0,
      conversionQty:
        Number(draft.conversionQty) || 0,
      unitCost: calculateUnitCost(
        Number(draft.purchasePrice) || 0,
        Number(draft.conversionQty) || 0,
      ),
      updatedAt: Date.now(),
    };

    const materialToSave: RawMaterial =
      editingId
        ? {
            ...cleaned,
            id: editingId,
          }
        : {
            ...cleaned,
            id: uid(),
            code:
              cleaned.code || createCode(),
          };

    try {
      await saveRawMaterial(
        userId,
        materialToSave,
      );

      resetForm();
    } catch (error) {
      console.error(
        'Unable to save Raw Material:',
        error,
      );

      alert(
        'Unable to save the Raw Material. Please try again.',
      );
    }
  }

  function editMaterial(
    material: RawMaterial,
  ) {
    setDraft(material);
    setEditingId(material.id);
    document.querySelectorAll<HTMLDetailsElement>('[data-mrb-editor="raw"]').forEach(el => { el.open = true; });

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  async function duplicateMaterial(
    material: RawMaterial,
  ) {
    if (!userId) {
      alert(
        'Please sign in to your Google account before duplicating a Raw Material.',
      );
      return;
    }

    const copy: RawMaterial = {
      ...material,
      id: uid(),
      code: createCode(),
      name: `${material.name} Copy`,
      updatedAt: Date.now(),
    };

    try {
      await saveRawMaterial(userId, copy);
    } catch (error) {
      console.error(
        'Unable to duplicate Raw Material:',
        error,
      );

      alert(
        'Unable to duplicate the Raw Material. Please try again.',
      );
    }
  }

  async function deleteMaterial(id: string) {
    if (!userId) {
      alert(
        'Please sign in to your Google account before deleting a Raw Material.',
      );
      return;
    }

    const material = materials.find(
      (item) => item.id === id,
    );

    if (!material) return;

    if (
      !confirm(
        `Delete raw material "${material.name}"?`,
      )
    ) {
      return;
    }

    try {
      await deleteRawMaterial(userId, id);

      if (editingId === id) {
        resetForm();
      }
    } catch (error) {
      console.error(
        'Unable to delete Raw Material:',
        error,
      );

      alert(
        'Unable to delete the Raw Material. Please try again.',
      );
    }
  }

  function exportPdf() {
    const rows = filteredMaterials
      .map(
        (item) => `
          <tr>
            <td>
              <strong>${escapeHtml(
                item.name,
              )}</strong><br />
              <small>${escapeHtml(
                item.code,
              )}</small>
            </td>
            <td>${escapeHtml(
              item.category || '—',
            )}</td>
            <td>
              ${escapeHtml(
                item.supplier || '—',
              )}<br />
              <small>${escapeHtml(
                item.brand ||
                  item.sku ||
                  '—',
              )}</small>
            </td>
            <td>
              ${item.purchaseQty}
              ${item.purchaseUom}
            </td>
            <td>
              ${money(item.purchasePrice)}
            </td>
            <td>
              ${item.conversionQty}
              ${item.baseUom}
            </td>
            <td>
              ${money(item.unitCost)}
              / ${item.baseUom}
            </td>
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
            <p class="eyebrow">
              Recipe System
            </p>

            <h1>
              Raw Materials Masterlist
            </h1>

            <div class="meta">
              Generated by Chef Alex ·
              ${new Date().toLocaleDateString(
                'en-PH',
              )} ·
              ${filteredMaterials.length}
              item(s)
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
                `<tr>
                  <td
                    colspan="8"
                    style="text-align:center;"
                  >
                    No raw materials available.
                  </td>
                </tr>`
              }
            </tbody>
          </table>

          <footer>
            <span>
              Copyright © Chef Alex.
              Unauthorized duplication or
              distribution is prohibited.
            </span>

            <span>
              Raw Materials Masterlist
            </span>
          </footer>

          <script>
            window.print();
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open(
      '',
      '_blank',
      'width=1200,height=900',
    );

    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  function exportCsv() {
    const headers: Array<keyof RawMaterial> = [
      'id',
      'code',
      'name',
      'category',
      'brand',
      'supplier',
      'supplierContact',
      'sku',
      'purchaseUom',
      'purchaseQty',
      'purchasePrice',
      'conversionQty',
      'baseUom',
      'unitCost',
      'status',
      'notes',
      'updatedAt',
    ];

    const rows = materials.map((item) =>
      headers
        .map((field) =>
          escapeCsvValue(item[field]),
        )
        .join(','),
    );

    const csv = [
      headers
        .map((field) =>
          escapeCsvValue(field),
        )
        .join(','),
      ...rows,
    ].join('\r\n');

    const blob = new Blob(
      [`\uFEFF${csv}`],
      {
        type: 'text/csv;charset=utf-8;',
      },
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date()
      .toISOString()
      .slice(0, 10);

    link.href = url;
    link.download =
      `raw-materials-${dateStamp}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 0);
  }

  function renderActionFeedback() {
    return (
      <>
        {clickBurst && (
          <div
            key={`burst-${clickBurst.id}`}
            className="raw-click-fireworks"
            style={
              {
                '--burst-x': `${clickBurst.x}px`,
                '--burst-y': `${clickBurst.y}px`,
              } as CSSProperties
            }
            aria-hidden="true"
          >
            {Array.from({
              length: 18,
            }).map((_, index) => (
              <span
                key={`${clickBurst.id}-${index}`}
                style={
                  {
                    '--i': index,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {actionToast && (
          <div
            key={`toast-${actionToast.id}`}
            className={`raw-action-toast raw-action-toast--${actionToast.variant}`}
            role="status"
          >
            <div
              className="raw-action-toast__fireworks"
              aria-hidden="true"
            >
              {Array.from({
                length: 18,
              }).map((_, index) => (
                <span
                  key={`${actionToast.id}-toast-${index}`}
                  style={
                    {
                      '--i': index,
                    } as CSSProperties
                  }
                />
              ))}
            </div>

            <div
              className="raw-action-toast__icon"
              aria-hidden="true"
            >
              {actionToast.variant ===
              'navigation'
                ? '⌂'
                : actionToast.variant ===
                    'export'
                  ? 'PDF'
                  : actionToast.variant ===
                      'csv'
                    ? 'CSV'
                    : actionToast.variant ===
                        'save'
                      ? '✓'
                      : actionToast.variant ===
                          'danger'
                        ? '!'
                        : '✦'}
            </div>

            <div className="raw-action-toast__copy">
              <strong>
                {actionToast.label}
              </strong>

              <p>
                {actionToast.message}
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  if (!authReady || !userId) {
    return <div className="mrb-loading" role="status"><span />Loading workspace… <button type="button" onClick={() => window.location.reload()}>Retry</button></div>;
  }

  return (
    <main className="raw-page">
      <section className="raw-hero">
        <div>
          <p className="raw-eyebrow">
            Recipe System
          </p>

          <h1>Raw Materials</h1>

          
        </div>

        <div className="raw-hero-actions">
          <Link
            href="/myrecipebook/dashboard"
            className="raw-link raw-interactive-control raw-interactive-control--dashboard"
            onClick={(event) =>
              openAnimatedLink(
                event,
                '/myrecipebook/dashboard',
                'Dashboard',
              )
            }
          >
            Dashboard
          </Link>

          <button
            type="button"
            className="raw-link raw-interactive-control raw-interactive-control--export"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'Export PDF',
                'export',
                exportPdf,
                360,
              )
            }
          >
            Export PDF
          </button>

          <button
            type="button"
            className="raw-link raw-interactive-control raw-interactive-control--export"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'Export CSV',
                'csv',
                exportCsv,
                360,
              )
            }
          >
            Export CSV
          </button>

          <button
            type="button"
            className="raw-primary raw-interactive-control raw-interactive-control--primary"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'New Product',
                'action',
                resetForm,
                240,
              )
            }
          >
            New Product
          </button>
        </div>
      </section>

      <section className="raw-stats">
        <article>
          <span>Total Products</span>
          <strong>
            {materials.length}
          </strong>
        </article>

        <article>
          <span>Active</span>
          <strong>
            {activeCount}
          </strong>
        </article>

        <article>
          <span>Inactive</span>
          <strong>
            {inactiveCount}
          </strong>
        </article>

        <article>
          <span>
            Average Unit Cost
          </span>

          <strong>
            {money(averageUnitCost)}
          </strong>
        </article>
      </section>

      <details className="raw-form-card mrb-fold" data-mrb-editor="raw"><summary>Product details</summary>
        <div className="raw-section-head">
          <div>
            <p className="raw-eyebrow">
              {editingId
                ? 'Edit Product'
                : 'Add Product'}
            </p>

            <h2>
              {editingId
                ? 'Update Raw Material'
                : 'New Raw Material'}
            </h2>
          </div>
        </div>

        <div className="raw-form-grid">
          <label>
            Product Code

            <input
              value={draft.code}
              onChange={(e) =>
                updateDraft(
                  'code',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Product Name

            <input
              value={draft.name}
              onChange={(e) =>
                updateDraft(
                  'name',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Product Category

            <input
              value={draft.category}
              onChange={(e) =>
                updateDraft(
                  'category',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Brand

            <input
              value={draft.brand}
              onChange={(e) =>
                updateDraft(
                  'brand',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Supplier

            <input
              value={draft.supplier}
              onChange={(e) =>
                updateDraft(
                  'supplier',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Supplier Contact

            <input
              value={draft.supplierContact}
              onChange={(e) =>
                updateDraft(
                  'supplierContact',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Barcode / SKU

            <input
              value={draft.sku}
              onChange={(e) =>
                updateDraft(
                  'sku',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Purchase UOM

            <select
              value={draft.purchaseUom}
              onChange={(e) =>
                updateDraft(
                  'purchaseUom',
                  e.target
                    .value as PurchaseUom,
                )
              }
            >
              <option value="kg">kg</option>
              <option value="gm">gm</option>
              <option value="l">l</option>
              <option value="ml">ml</option>
              <option value="bottle">
                bottle
              </option>
              <option value="case">
                case
              </option>
              <option value="box">
                box
              </option>
              <option value="pack">
                pack
              </option>
              <option value="pc">
                pc
              </option>
            </select>
          </label>

          <label>
            Purchase Quantity

            <input
              type="number"
              min={0}
              step="any"
              value={
                draft.purchaseQty === 0
                  ? ''
                  : draft.purchaseQty
              }
              onChange={(e) =>
                updateDraft(
                  'purchaseQty',
                  Number(
                    e.target.value,
                  ),
                )
              }
            />
          </label>

          <label>
            Purchase Price

            <input
              type="number"
              min={0}
              step="any"
              value={
                draft.purchasePrice === 0
                  ? ''
                  : draft.purchasePrice
              }
              onChange={(e) =>
                updateDraft(
                  'purchasePrice',
                  Number(
                    e.target.value,
                  ),
                )
              }
            />
          </label>

          <label>
            Conversion Quantity

            <input
              type="number"
              min={0}
              step="any"
              value={
                draft.conversionQty === 0
                  ? ''
                  : draft.conversionQty
              }
              onChange={(e) =>
                updateDraft(
                  'conversionQty',
                  Number(
                    e.target.value,
                  ),
                )
              }
            />
          </label>

          <label>
            Base UOM

            <select
              value={draft.baseUom}
              onChange={(e) =>
                updateDraft(
                  'baseUom',
                  e.target
                    .value as BaseUom,
                )
              }
            >
              <option value="gm">
                gm
              </option>
              <option value="ml">
                ml
              </option>
              <option value="pc">
                pc
              </option>
            </select>
          </label>

          <label>
            Unit Cost

            <input
              value={`${money(
                draft.unitCost,
              )} / ${draft.baseUom}`}
              readOnly
            />
          </label>

          <label>
            Status

            <select
              value={draft.status}
              onChange={(e) =>
                updateDraft(
                  'status',
                  e.target
                    .value as RawMaterial['status'],
                )
              }
            >
              <option value="Active">
                Active
              </option>
              <option value="Inactive">
                Inactive
              </option>
            </select>
          </label>

          <label className="raw-span-2">
            Notes

            <textarea
              value={draft.notes}
              onChange={(e) =>
                updateDraft(
                  'notes',
                  e.target.value,
                )
              }
              rows={4}
            />
          </label>
        </div>

        <div className="raw-actions">
          <button
            type="button"
            className="raw-primary raw-interactive-control raw-interactive-control--primary"
            onClick={(event) =>
              runAnimatedAction(
                event,
                editingId
                  ? 'Save Changes'
                  : 'Add Product',
                'save',
                saveMaterial,
                260,
              )
            }
          >
            {editingId
              ? 'Save Changes'
              : 'Add Product'}
          </button>

          <button
            type="button"
            className="raw-secondary raw-interactive-control"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'Clear Form',
                'action',
                resetForm,
                220,
              )
            }
          >
            Clear
          </button>
        </div>
      </details>

      <section className="raw-table-card">
        <div className="raw-section-head">
          <div>
            <p className="raw-eyebrow">
              Masterlist
            </p>

            <h2>
              Product Database
            </h2>
          </div>

          <div className="raw-table-controls">
            {isDatabaseOpen && (
              <input
                className="raw-search"
                value={search}
                onChange={(e) =>
                  setSearch(
                    e.target.value,
                  )
                }
                placeholder="Search product, category, supplier, SKU..."
              />
            )}

            <button
              type="button"
              className="raw-secondary raw-interactive-control"
              onClick={() =>
                setIsDatabaseOpen(
                  (prev) => !prev,
                )
              }
              aria-expanded={
                isDatabaseOpen
              }
            >
              {isDatabaseOpen
                ? 'Collapse'
                : 'Expand'}
            </button>
          </div>
        </div>

        {isDatabaseOpen && (
          <>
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
                  {paginatedMaterials.map(
                    (item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>
                            {item.name}
                          </strong>

                          <span>
                            {item.code}
                          </span>
                        </td>

                        <td>
                          {item.category}
                        </td>

                        <td>
                          <strong>
                            {item.supplier ||
                              '—'}
                          </strong>

                          <span>
                            {item.brand ||
                              item.sku ||
                              '—'}
                          </span>
                        </td>

                        <td>
                          {
                            item.purchaseQty
                          }{' '}
                          {
                            item.purchaseUom
                          }{' '}
                          /{' '}
                          {money(
                            item.purchasePrice,
                          )}
                        </td>

                        <td>
                          {money(
                            item.unitCost,
                          )}
                        </td>

                        <td>
                          {item.baseUom}
                        </td>

                        <td>
                          <em
                            className={
                              item.status ===
                              'Active'
                                ? 'is-active'
                                : 'is-inactive'
                            }
                          >
                            {
                              item.status
                            }
                          </em>
                        </td>

                        <td>
                          <div className="raw-row-actions">
                            <button
                              type="button"
                              className="raw-interactive-control"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `Edit ${item.name}`,
                                  'action',
                                  () =>
                                    editMaterial(
                                      item,
                                    ),
                                  260,
                                )
                              }
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="raw-interactive-control"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `Duplicate ${item.name}`,
                                  'action',
                                  () =>
                                    duplicateMaterial(
                                      item,
                                    ),
                                  260,
                                )
                              }
                            >
                              Duplicate
                            </button>

                            <button
                              type="button"
                              className="raw-interactive-control raw-interactive-control--danger"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `Delete ${item.name}`,
                                  'danger',
                                  () =>
                                    deleteMaterial(
                                      item.id,
                                    ),
                                  260,
                                )
                              }
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}

                  {filteredMaterials.length ===
                    0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="raw-empty"
                      >
                        No raw materials
                        found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredMaterials.length >
              0 && (
              <div className="raw-pagination">
                <span>
                  Showing{' '}
                  {(currentPage - 1) *
                    PAGE_SIZE +
                    1}
                  –
                  {Math.min(
                    currentPage *
                      PAGE_SIZE,
                    filteredMaterials.length,
                  )}{' '}
                  of{' '}
                  {
                    filteredMaterials.length
                  }
                </span>

                <div className="raw-pagination__actions">
                  <button
                    type="button"
                    className="raw-secondary raw-interactive-control"
                    onClick={() =>
                      setCurrentPage(
                        (prev) =>
                          Math.max(
                            1,
                            prev - 1,
                          ),
                      )
                    }
                    disabled={
                      currentPage === 1
                    }
                  >
                    Previous
                  </button>

                  <strong>
                    Page {currentPage} of{' '}
                    {totalPages}
                  </strong>

                  <button
                    type="button"
                    className="raw-secondary raw-interactive-control"
                    onClick={() =>
                      setCurrentPage(
                        (prev) =>
                          Math.min(
                            totalPages,
                            prev + 1,
                          ),
                      )
                    }
                    disabled={
                      currentPage ===
                      totalPages
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {renderActionFeedback()}

      <style jsx global>{`
        .raw-page {
          width: min(
            1320px,
            calc(100% - 32px)
          );
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .raw-hero,
        .raw-form-card,
        .raw-table-card,
        .raw-stats article {
          border: 1px solid
            rgba(214, 161, 58, 0.18);
          background: rgba(
            255,
            255,
            255,
            0.78
          );
          box-shadow: 0 22px 70px
            rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .raw-hero {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          align-items: flex-end;
          margin-bottom: 18px;
          padding: clamp(
            28px,
            5vw,
            56px
          );
          border-radius: 34px;
          background:
            radial-gradient(
              circle at 14% 12%,
              rgba(
                240,
                185,
                74,
                0.18
              ),
              transparent 34%
            ),
            radial-gradient(
              circle at 84% 24%,
              rgba(
                255,
                200,
                90,
                0.14
              ),
              transparent 30%
            ),
            rgba(
              255,
              255,
              255,
              0.78
            );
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
          font-size: clamp(
            48px,
            8vw,
            112px
          );
          line-height: 0.86;
        }

        .raw-hero p:not(
            .raw-eyebrow
          ) {
          max-width: 660px;
          margin: 18px 0 0;
          color: rgba(
            23,
            29,
            31,
            0.68
          );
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
          border: 1px solid
            rgba(214, 161, 58, 0.22);
          cursor: pointer;
          text-decoration: none;
          font-size: 13px;
          font-weight: 900;
        }

        .raw-primary {
          color: #171d1f;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #d6a13a
          );
          box-shadow: 0 12px 34px
            rgba(
              214,
              161,
              58,
              0.22
            );
        }

        .raw-secondary,
        .raw-link,
        .raw-row-actions button {
          color: #171d1f;
          background: rgba(
            255,
            255,
            255,
            0.78
          );
        }

        .raw-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .raw-interactive-control {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          transform: translate3d(
            0,
            0,
            0
          );
          transform-origin: center;
          transition:
            transform 220ms
              cubic-bezier(
                0.22,
                1,
                0.36,
                1
              ),
            box-shadow 220ms
              cubic-bezier(
                0.22,
                1,
                0.36,
                1
              ),
            border-color 220ms ease,
            filter 220ms ease,
            background 220ms ease;
        }

        .raw-interactive-control::before {
          content: '';
          position: absolute;
          inset: -70% auto -70% -85%;
          z-index: 1;
          width: 65%;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(
              255,
              255,
              255,
              0.6
            ),
            transparent
          );
          transform: translateX(0)
            rotate(12deg);
          opacity: 0;
          pointer-events: none;
        }

        .raw-interactive-control::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          opacity: 0;
          background:
            radial-gradient(
              circle at 20% 0%,
              rgba(
                240,
                185,
                74,
                0.22
              ),
              transparent 42%
            ),
            radial-gradient(
              circle at 90% 15%,
              rgba(
                255,
                255,
                255,
                0.42
              ),
              transparent 34%
            );
          transition: opacity 220ms
            ease;
          pointer-events: none;
        }

        .raw-interactive-control:hover {
          transform: translateY(-7px)
            scale(1.03);
          border-color: rgba(
            214,
            161,
            58,
            0.48
          );
          filter: saturate(1.12);
          box-shadow:
            0 26px 70px
              rgba(
                11,
                15,
                16,
                0.15
              ),
            0 12px 34px
              rgba(
                214,
                161,
                58,
                0.24
              );
        }

        .raw-interactive-control:hover::before {
          opacity: 1;
          animation: rawPremiumSweep
            760ms ease forwards;
        }

        .raw-interactive-control:hover::after {
          opacity: 1;
        }

        .raw-interactive-control:active {
          transform: scale(0.95);
        }

        .raw-interactive-control
          > * {
          position: relative;
          z-index: 2;
        }

        .raw-interactive-control--primary:hover {
          box-shadow:
            0 28px 76px
              rgba(
                11,
                15,
                16,
                0.16
              ),
            0 14px 40px
              rgba(
                214,
                161,
                58,
                0.36
              );
        }

        .raw-interactive-control--dashboard:hover {
          background: rgba(
            255,
            255,
            255,
            0.9
          );
        }

        .raw-interactive-control--export:hover {
          background: rgba(
            255,
            255,
            255,
            0.9
          );
        }

        .raw-interactive-control--danger:hover {
          border-color: rgba(
            180,
            35,
            24,
            0.32
          );
          box-shadow:
            0 24px 64px
              rgba(
                11,
                15,
                16,
                0.12
              ),
            0 10px 28px
              rgba(
                180,
                35,
                24,
                0.14
              );
        }

        .raw-stats {
          display: grid;
          grid-template-columns: repeat(
            4,
            minmax(0, 1fr)
          );
          gap: 14px;
          margin-bottom: 18px;
        }

        .raw-stats article {
          padding: 18px;
          border-radius: 22px;
          transition:
            transform 220ms
              cubic-bezier(
                0.22,
                1,
                0.36,
                1
              ),
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .raw-stats article:hover {
          transform: translateY(-5px);
          border-color: rgba(
            214,
            161,
            58,
            0.34
          );
          box-shadow:
            0 26px 76px
              rgba(
                11,
                15,
                16,
                0.13
              ),
            0 10px 26px
              rgba(
                214,
                161,
                58,
                0.15
              );
        }

        .raw-stats span {
          display: block;
          margin-bottom: 8px;
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .raw-stats strong {
          display: block;
          color: #171d1f;
          font-size: clamp(
            22px,
            2.5vw,
            34px
          );
          line-height: 1;
          font-weight: 950;
          letter-spacing: -0.05em;
        }

        .raw-form-card,
        .raw-table-card {
          padding: clamp(
            18px,
            3vw,
            30px
          );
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
          font-size: clamp(
            32px,
            4vw,
            62px
          );
          line-height: 0.94;
        }

        .raw-form-grid {
          display: grid;
          grid-template-columns: repeat(
            4,
            minmax(0, 1fr)
          );
          gap: 14px;
        }

        label {
          display: grid;
          gap: 8px;
          color: rgba(
            23,
            29,
            31,
            0.68
          );
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        input,
        select,
        textarea {
          width: 100%;
          border: 1px solid
            rgba(
              23,
              29,
              31,
              0.14
            );
          border-radius: 14px;
          padding: 12px;
          color: #171d1f;
          background: rgba(
            255,
            255,
            255,
            0.86
          );
          font-size: 14px;
          outline: none;
          transition:
            border-color 180ms ease,
            box-shadow 180ms ease,
            transform 180ms ease,
            background 180ms ease;
        }

        textarea {
          resize: vertical;
        }

        input[type='number'] {
          appearance: textfield;
          -moz-appearance: textfield;
        }

        input[type='number']::-webkit-outer-spin-button,
        input[type='number']::-webkit-inner-spin-button {
          margin: 0;
          -webkit-appearance: none;
        }

        input:focus,
        select:focus,
        textarea:focus {
          border-color: rgba(
            214,
            161,
            58,
            0.55
          );
          box-shadow: 0 0 0 4px
            rgba(
              214,
              161,
              58,
              0.12
            );
          background: rgba(
            255,
            255,
            255,
            0.96
          );
          transform: translateY(-1px);
        }

        .raw-span-2 {
          grid-column: span 2;
        }

        .raw-actions {
          margin-top: 18px;
        }

        .raw-table-controls {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .raw-search {
          max-width: 360px;
        }

        .raw-pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid
            rgba(
              214,
              161,
              58,
              0.16
            );
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 12px;
          font-weight: 800;
        }

        .raw-pagination__actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .raw-pagination__actions
          strong {
          min-width: 94px;
          text-align: center;
          color: #171d1f;
          font-size: 12px;
          font-weight: 900;
        }

        .raw-pagination
          button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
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
          color: rgba(
            23,
            29,
            31,
            0.56
          );
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.08em;
          text-align: left;
          text-transform: uppercase;
        }

        td {
          padding: 14px 12px;
          background: rgba(
            255,
            255,
            255,
            0.72
          );
          border-top: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          border-bottom: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          color: rgba(
            23,
            29,
            31,
            0.76
          );
          font-size: 13.5px;
          font-weight: 650;
          vertical-align: top;
        }

        td:first-child {
          border-left: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          border-radius:
            18px 0 0 18px;
        }

        td:last-child {
          border-right: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          border-radius:
            0 18px 18px 0;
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
          color: rgba(
            23,
            29,
            31,
            0.52
          );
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
          background: rgba(
            34,
            197,
            94,
            0.12
          );
        }

        .is-inactive {
          color: #7f1d1d;
          background: rgba(
            239,
            68,
            68,
            0.12
          );
        }

        .raw-empty {
          text-align: center;
          border-radius: 18px !important;
        }

        .raw-action-toast {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 2147483647;
          min-width: min(
            360px,
            calc(100vw - 48px)
          );
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 18px;
          border-radius: 22px;
          border: 1px solid
            rgba(
              214,
              161,
              58,
              0.32
            );
          color: #171d1f;
          background:
            radial-gradient(
              circle at 16% 0%,
              rgba(
                240,
                185,
                74,
                0.26
              ),
              transparent 42%
            ),
            rgba(
              255,
              255,
              255,
              0.94
            );
          box-shadow:
            0 28px 90px
              rgba(
                11,
                15,
                16,
                0.22
              ),
            0 0 0 8px
              rgba(
                214,
                161,
                58,
                0.08
              );
          backdrop-filter: blur(18px);
          animation:
            rawToastGrandEntrance
            420ms
            cubic-bezier(
              0.22,
              1,
              0.36,
              1
            )
            both;
        }

        .raw-action-toast--danger {
          border-color: rgba(
            180,
            35,
            24,
            0.24
          );
          box-shadow:
            0 28px 90px
              rgba(
                11,
                15,
                16,
                0.22
              ),
            0 0 0 8px
              rgba(
                180,
                35,
                24,
                0.06
              );
        }

        .raw-action-toast__icon {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          flex: 0 0 48px;
          border-radius: 18px;
          color: #171d1f;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #d6a13a
          );
          box-shadow:
            0 14px 30px
              rgba(
                214,
                161,
                58,
                0.34
              ),
            inset 0 1px 0
              rgba(
                255,
                255,
                255,
                0.62
              );
          font-size: 15px;
          font-weight: 950;
          animation: rawToastIconPop
            780ms ease both;
        }

        .raw-action-toast__copy
          strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 950;
        }

        .raw-action-toast__copy p {
          margin: 4px 0 0;
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 12px;
          font-weight: 750;
        }

        .raw-action-toast__fireworks {
          position: absolute;
          inset:
            50% auto auto 50%;
          pointer-events: none;
        }

        .raw-action-toast__fireworks
          span {
          --angle: calc(
            var(--i) * 20deg
          );
          position: absolute;
          left: 0;
          top: 0;
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #fff4c2
          );
          box-shadow: 0 0 18px
            rgba(
              255,
              200,
              90,
              0.9
            );
          transform: rotate(
              var(--angle)
            )
            translateX(0);
          animation: rawToastFirework
            900ms ease-out both;
        }

        .raw-click-fireworks {
          position: fixed;
          left: var(--burst-x);
          top: var(--burst-y);
          z-index: 2147483646;
          width: 1px;
          height: 1px;
          pointer-events: none;
        }

        .raw-click-fireworks span {
          --angle: calc(
            var(--i) * 20deg
          );
          position: absolute;
          left: 0;
          top: 0;
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #fff4c2
          );
          box-shadow:
            0 0 18px
              rgba(
                255,
                200,
                90,
                0.95
              ),
            0 0 34px
              rgba(
                214,
                161,
                58,
                0.5
              );
          transform: rotate(
              var(--angle)
            )
            translateX(0);
          animation: rawClickFirework
            880ms ease-out both;
        }

        @keyframes rawPremiumSweep {
          from {
            transform: translateX(0)
              rotate(12deg);
          }

          to {
            transform: translateX(
                440%
              )
              rotate(12deg);
          }
        }

        @keyframes rawToastGrandEntrance {
          from {
            opacity: 0;
            transform: translateY(
                24px
              )
              scale(0.92);
          }

          to {
            opacity: 1;
            transform: translateY(0)
              scale(1);
          }
        }

        @keyframes rawToastIconPop {
          0% {
            transform: scale(0.72)
              rotate(-12deg);
          }

          55% {
            transform: scale(1.18)
              rotate(8deg);
          }

          100% {
            transform: scale(1)
              rotate(0deg);
          }
        }

        @keyframes rawToastFirework {
          0% {
            opacity: 1;
            transform: rotate(
                var(--angle)
              )
              translateX(0)
              scale(1);
          }

          100% {
            opacity: 0;
            transform: rotate(
                var(--angle)
              )
              translateX(118px)
              scale(0.15);
          }
        }

        @keyframes rawClickFirework {
          0% {
            opacity: 1;
            transform: rotate(
                var(--angle)
              )
              translateX(0)
              scale(1);
          }

          62% {
            opacity: 1;
          }

          100% {
            opacity: 0;
            transform: rotate(
                var(--angle)
              )
              translateX(96px)
              scale(0.12);
          }
        }

        @media (max-width: 1040px) {
          .raw-stats,
          .raw-form-grid {
            grid-template-columns: repeat(
              2,
              minmax(0, 1fr)
            );
          }

          .raw-span-2 {
            grid-column: span 2;
          }
        }

        @media (max-width: 720px) {
          .raw-page {
            width: min(
              100% - 24px,
              1320px
            );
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

          .raw-table-controls,
          .raw-pagination,
          .raw-pagination__actions {
            align-items: stretch;
          }

          .raw-table-controls,
          .raw-pagination {
            display: grid;
          }

          .raw-pagination__actions {
            justify-content: flex-start;
          }

          .raw-search {
            max-width: none;
          }

          .raw-action-toast {
            right: 14px;
            bottom: 14px;
            min-width: calc(
              100vw - 28px
            );
          }
        }
      `}</style>
    </main>
  );
}