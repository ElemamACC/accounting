import { safeHtml } from './safeHtml.js';
import type { AttemptRecord, Lang } from '../domain/types.js';
import {
  fetchPackageCatalog,
  getTotalInstalledBytes,
  installPackageAtomically,
  listInstalledPackages,
  loadLastValidRuntimeConfig,
  refreshRuntimeConfig,
  removeInstalledPackage
} from '../storage/packageStore.js';
import type { CatalogPackageItem } from '../domain/packagesConfig.js';

function formatBytes(bytes: number, lang: Lang): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = (bytes / 1024).toFixed(1);
  return lang === 'ar' ? `${kb} كيلوبايت` : `${kb} KB`;
}

export function renderPackagesManagerView(
  lang: Lang,
  attempts: AttemptRecord[],
  onBack: () => void,
  onSelectProjectPath?: (path: string) => void
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'container';

  let statusMessage = '';
  let statusKind: 'info' | 'error' | 'success' = 'info';
  let catalogItems: CatalogPackageItem[] = [];
  let loadingCatalog = true;

  const topCard = document.createElement('div');
  topCard.className = 'card';
  topCard.style.display = 'flex';
  topCard.style.justifyContent = 'space-between';
  topCard.style.alignItems = 'center';
  topCard.style.flexWrap = 'wrap';
  topCard.style.gap = '0.75rem';

  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = safeHtml(`
    <h2 style="margin:0;">${lang === 'ar' ? 'إدارة الحزم عند الطلب والإعدادات الحية' : 'On-Demand Packages & Runtime Config'}</h2>
    <p style="margin:0.25rem 0 0; color:var(--muted); font-size:0.88rem;">
      ${
        lang === 'ar'
          ? 'تنزيل وتحقق من SHA-256 للتشغيل أوفلاين • حماية الإصدار المرتبط بمحاولة جارية'
          : 'Download & SHA-256 verification for offline use • Protects versions linked to active attempts'
      }
    </p>
  `);

  const backBtn = document.createElement('button');
  backBtn.className = 'btn';
  backBtn.style.minHeight = '44px';
  backBtn.textContent = lang === 'ar' ? '← العودة للرئيسية' : '← Back to Home';
  backBtn.onclick = onBack;

  topCard.append(titleWrap, backBtn);
  container.appendChild(topCard);

  const host = document.createElement('div');
  container.appendChild(host);

  function renderBody(): void {
    host.replaceChildren();
    const cfg = loadLastValidRuntimeConfig();
    const installed = listInstalledPackages();
    const totalBytes = getTotalInstalledBytes();

    const metaCard = document.createElement('div');
    metaCard.className = 'card';
    metaCard.innerHTML = safeHtml(`
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <div>
          <strong>${lang === 'ar' ? 'إصدار المحتوى النشط:' : 'Active Content Version:'}</strong> v${cfg.contentVersion}
          <span style="color:var(--muted); font-size:0.85rem;">(${lang === 'ar' ? 'تاريخ المراجعة:' : 'Reviewed:'} ${cfg.reviewedAt})</span>
        </div>
        <span class="badge badge-info">
          ${lang === 'ar' ? 'المساحة المخزنة للحزم:' : 'Stored Packages Size:'} ${formatBytes(totalBytes, lang)}
        </span>
      </div>
    `);

    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'btn';
    refreshBtn.style.minHeight = '44px';
    refreshBtn.style.marginTop = '0.75rem';
    refreshBtn.textContent =
      lang === 'ar' ? '🔄 فحص تحديث config.json الآمن' : '🔄 Check Safe config.json Update';
    refreshBtn.onclick = async () => {
      const res = await refreshRuntimeConfig();
      if (res.updated) {
        statusKind = 'success';
        statusMessage =
          lang === 'ar'
            ? 'تم تحديث الإعدادات الحية بنجاح دون المساس بمحاولاتك الجارية.'
            : 'Runtime configuration updated safely without altering active attempts.';
      } else {
        console.error('Runtime configuration refresh failed', res.error);
        statusKind = 'error';
        statusMessage =
          lang === 'ar'
            ? 'تعذر التحديث؛ أُبقيت الإعدادات السابقة دون تغيير.'
            : 'The update could not be applied; previous settings were kept.';
      }
      renderBody();
    };
    metaCard.appendChild(refreshBtn);

    if (statusMessage) {
      const alertBox = document.createElement('div');
      alertBox.className = `feedback-box ${statusKind === 'error' ? 'error' : statusKind === 'success' ? 'success' : ''}`;
      alertBox.textContent = statusMessage;
      metaCard.appendChild(alertBox);
    }

    host.appendChild(metaCard);

    if (loadingCatalog) {
      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'card';
      loadingDiv.textContent = lang === 'ar' ? 'جاري تحميل فهرس الحزم...' : 'Loading package catalog...';
      host.appendChild(loadingDiv);
      return;
    }

    for (const pkg of catalogItems) {
      const isInstalled = installed.some((i) => i.id === pkg.id && i.version === pkg.version);
      const inProgress = attempts.some(
        (a) => a.projectId === pkg.id && a.projectVersion === pkg.version && a.status === 'in_progress'
      );

      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = safeHtml(`
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <span class="badge badge-info">${pkg.type.toUpperCase()} • v${pkg.version} • ~${formatBytes(pkg.sizeBytes, lang)}</span>
          <span class="badge ${isInstalled ? 'badge-success' : 'badge-info'}">
            ${
              isInstalled
                ? lang === 'ar'
                  ? 'مثبتة أوفلاين ✓'
                  : 'Installed Offline ✓'
                : lang === 'ar'
                  ? 'متاحة للتنزيل'
                  : 'Available'
            }
          </span>
        </div>
        <h3 style="margin:0.6rem 0 0.3rem;">${pkg.title[lang]}</h3>
        <p style="margin:0 0 0.85rem; color:var(--muted); font-size:0.9rem;">${pkg.description[lang]}</p>
      `);

      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.flexWrap = 'wrap';
      btnRow.style.gap = '0.5rem';

      const dlBtn = document.createElement('button');
      dlBtn.className = 'btn btn-primary';
      dlBtn.style.minHeight = '44px';
      dlBtn.textContent = isInstalled
        ? lang === 'ar'
          ? 'إعادة التحقق والتنزيل'
          : 'Re-verify & Download'
        : lang === 'ar'
          ? '⬇️ تنزيل وتفعيل أوفلاين'
          : '⬇️ Download & Activate Offline';
      dlBtn.onclick = async () => {
        const res = await installPackageAtomically(pkg);
        if (res.ok) {
          statusKind = 'success';
          statusMessage =
            lang === 'ar'
              ? `تم تنزيل وتفعيل حزمة (${pkg.title.ar}) بعد التحقق من التجزئة والمخطط.`
              : `Downloaded and activated (${pkg.title.en}) after hash and schema verification.`;
        } else {
          console.error('Package download or validation failed', res.error);
          statusKind = 'error';
          statusMessage =
            lang === 'ar'
              ? 'تعذر تنزيل الحزمة أو التحقق منها. بياناتك الحالية لم تتغير.'
              : 'The package could not be downloaded or verified. Your existing data was not changed.';
        }
        renderBody();
      };
      btnRow.appendChild(dlBtn);

      if (isInstalled && onSelectProjectPath) {
        const openBtn = document.createElement('button');
        openBtn.className = 'btn';
        openBtn.style.minHeight = '44px';
        openBtn.textContent = lang === 'ar' ? 'فتح المشروع للتدريب' : 'Open Project';
        openBtn.onclick = () => onSelectProjectPath(pkg.path);
        btnRow.appendChild(openBtn);
      }

      if (isInstalled) {
        const delBtn = document.createElement('button');
        delBtn.className = 'btn btn-danger';
        delBtn.style.minHeight = '44px';
        delBtn.disabled = inProgress;
        delBtn.textContent = inProgress
          ? lang === 'ar'
            ? '🔒 محمية (محاولة جارية)'
            : '🔒 Locked (Active Attempt)'
          : lang === 'ar'
            ? '🗑️ حذف من التخزين'
            : '🗑️ Remove from Cache';
        delBtn.onclick = async () => {
          const rm = await removeInstalledPackage(pkg.id, pkg.version, attempts);
          if (rm.ok) {
            statusKind = 'info';
            statusMessage =
              lang === 'ar'
                ? 'تم حذف الحزمة وتحرير المساحة.'
                : 'Package removed and storage freed.';
          } else {
            statusKind = 'error';
            console.error('Unable to remove installed package', rm.error);
            statusMessage =
              lang === 'ar'
                ? 'تعذر حذف الحزمة؛ تحقق من وجود محاولة نشطة ثم أعد المحاولة.'
                : 'The package could not be removed. Check for an active attempt and try again.';
          }
          renderBody();
        };
        btnRow.appendChild(delBtn);
      }

      card.appendChild(btnRow);
      host.appendChild(card);
    }
  }

  void (async () => {
    try {
      const cat = await fetchPackageCatalog();
      catalogItems = cat.packages;
    } catch (error) {
      console.error('Package catalog could not be loaded', error);
      catalogItems = [];
      statusKind = 'error';
      statusMessage =
        lang === 'ar'
          ? 'تعذر تحميل قائمة الحزم. تحقق من الاتصال أو أعد المحاولة.'
          : 'The package list could not be loaded. Check your connection or try again.';
    } finally {
      loadingCatalog = false;
      renderBody();
    }
  })();

  renderBody();
  return container;
}