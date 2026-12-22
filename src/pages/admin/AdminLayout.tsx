import React, { Suspense, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calculator,
  Camera,
  Download,
  ExternalLink,
  FolderTree,
  History,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Upload,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BackButton } from '../../components/ui/PageBackBar';
import { useAuth } from '../../context/AuthContext';
import { useCosting } from '../../context/CostingContext';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { AdminLoginPage } from './AdminLoginPage';

const AdminAlertsPanel = lazyWithRetry(() =>
  import('./AdminAlertsPanel').then((m) => ({ default: m.AdminAlertsPanel }))
);
const AdminAuditLogsPanel = lazyWithRetry(() =>
  import('./AdminAuditAndSecurityPanel').then((m) => ({ default: m.AdminAuditLogsPanel }))
);
const AdminSecuritySettingsPanel = lazyWithRetry(() =>
  import('./AdminAuditAndSecurityPanel').then((m) => ({ default: m.AdminSecuritySettingsPanel }))
);
const AdminBudgetsPanel = lazyWithRetry(() =>
  import('./AdminBudgetsPanel').then((m) => ({ default: m.AdminBudgetsPanel }))
);
const AdminCategoriesPanel = lazyWithRetry(() =>
  import('./AdminCategoriesPanel').then((m) => ({ default: m.AdminCategoriesPanel }))
);
const AdminDashboardOverview = lazyWithRetry(() =>
  import('./AdminDashboardOverview').then((m) => ({ default: m.AdminDashboardOverview }))
);
const AdminExportPanel = lazyWithRetry(() =>
  import('./AdminImportExportPanel').then((m) => ({ default: m.AdminExportPanel }))
);
const AdminImportPanel = lazyWithRetry(() =>
  import('./AdminImportExportPanel').then((m) => ({ default: m.AdminImportPanel }))
);
const AdminIngredientsPanel = lazyWithRetry(() =>
  import('./AdminIngredientsPanel').then((m) => ({ default: m.AdminIngredientsPanel }))
);
const AdminProductsPanel = lazyWithRetry(() =>
  import('./AdminProductsPanel').then((m) => ({ default: m.AdminProductsPanel }))
);
const AdminProfitAnalyticsPanel = lazyWithRetry(() =>
  import('./AdminProfitAnalyticsPanel').then((m) => ({ default: m.AdminProfitAnalyticsPanel }))
);
const AdminImagesPanel = lazyWithRetry(() =>
  import('./AdminPromotionsAndMediaPanel').then((m) => ({ default: m.AdminImagesPanel }))
);
const AdminMenuImageStudioPanel = lazyWithRetry(() =>
  import('./AdminMenuImageStudioPanel').then((m) => ({ default: m.AdminMenuImageStudioPanel }))
);
const AdminPromotionsPanel = lazyWithRetry(() =>
  import('./AdminPromotionsAndMediaPanel').then((m) => ({ default: m.AdminPromotionsPanel }))
);
const AdminRbacUsersPanel = lazyWithRetry(() =>
  import('./AdminRbacUsersPanel').then((m) => ({ default: m.AdminRbacUsersPanel }))
);
const AdminRecipesPanel = lazyWithRetry(() =>
  import('./AdminRecipesPanel').then((m) => ({ default: m.AdminRecipesPanel }))
);
const AdminPermissionsMatrixPanel = lazyWithRetry(() =>
  import('./AdminRolesPermissionsPanel').then((m) => ({ default: m.AdminPermissionsMatrixPanel }))
);
const AdminRolesPanel = lazyWithRetry(() =>
  import('./AdminRolesPermissionsPanel').then((m) => ({ default: m.AdminRolesPanel }))
);
const AdminSecurityDashboardPanel = lazyWithRetry(() =>
  import('./AdminSecurityDashboardPanel').then((m) => ({ default: m.AdminSecurityDashboardPanel }))
);
const AdminActivityLogsPanel = lazyWithRetry(() =>
  import('./AdminUsersLogsSettingsPanel').then((m) => ({ default: m.AdminActivityLogsPanel }))
);
const LegacyFirebaseStaffPanel = lazyWithRetry(() =>
  import('./AdminUsersLogsSettingsPanel').then((m) => ({ default: m.AdminUsersPanel }))
);

type AdminTab =
  | 'dashboard'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'audit-logs'
  | 'settings'
  | 'analytics'
  | 'ingredients'
  | 'recipes'
  | 'budgets'
  | 'alerts'
  | 'catalog-dashboard'
  | 'products'
  | 'categories'
  | 'promotions'
  | 'menu-images'
  | 'images'
  | 'import'
  | 'export'
  | 'staff-firebase'
  | 'activity-logs';

const VALID_TABS: ReadonlySet<AdminTab> = new Set<AdminTab>([
  'dashboard',
  'users',
  'roles',
  'permissions',
  'audit-logs',
  'settings',
  'analytics',
  'ingredients',
  'recipes',
  'budgets',
  'alerts',
  'catalog-dashboard',
  'products',
  'categories',
  'promotions',
  'menu-images',
  'images',
  'import',
  'export',
  'staff-firebase',
  'activity-logs',
]);

const D1_ONLY_TABS: ReadonlySet<AdminTab> = new Set<AdminTab>([
  'dashboard',
  'users',
  'roles',
  'permissions',
  'audit-logs',
]);

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    authReady: firebaseReady,
    isAuthorizedStaff,
    isManagerOrAbove: firebaseManagerOrAbove,
    isAdminOrOwner: firebaseAdminOrOwner,
    isOwner: firebaseOwner,
    actor: firebaseActor,
    logout: firebaseLogout,
  } = useAuth();

  const {
    ready: sessionReady,
    user: sessionUser,
    isAdminRole: hasD1Admin,
    hasPermission,
    hasMinRole,
    logoutSession,
  } = useSessionAuth();

  const { liveAlerts } = useCosting();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const hasLegacyStaff = Boolean(isAuthorizedStaff && firebaseActor);
  const isAuthenticatedAdmin = hasD1Admin || hasLegacyStaff;

  const activeTab: AdminTab = useMemo(() => {
    const rawSegment = location.pathname.replace(/^\/admin\/?/, '').split('/')[0] || '';
    if (rawSegment === 'logs') return 'activity-logs';
    if (VALID_TABS.has(rawSegment as AdminTab)) {
      return rawSegment as AdminTab;
    }
    return hasD1Admin ? 'dashboard' : 'analytics';
  }, [location.pathname, hasD1Admin]);

  if (!sessionReady || !firebaseReady) {
    return (
      <div className="min-h-screen bg-[#080B14] flex items-center justify-center text-sm text-[#B7BDCC]">
        กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
      </div>
    );
  }

  // Enforce forced password change or unauthenticated login gate
  if (sessionUser?.mustChangePassword || !isAuthenticatedAdmin) {
    return <AdminLoginPage />;
  }

  // Effective capabilities merging D1 RBAC + preserved Firebase Owner/Staff roles
  const canViewRbac = hasD1Admin && hasPermission('view');
  const canManageUsers = hasD1Admin && hasPermission('manage_users');
  const canManageRoles = hasD1Admin && (hasPermission('manage_roles') || hasPermission('view'));
  const canViewAudit = hasD1Admin && (hasMinRole('MANAGER') || hasPermission('manage_settings'));
  const canManageSettings =
    (hasD1Admin && (hasPermission('manage_settings') || hasMinRole('ADMIN'))) || firebaseOwner;

  const isManagerOrAbove = (hasD1Admin && hasMinRole('MANAGER')) || firebaseManagerOrAbove;
  const isEditorOrAbove = (hasD1Admin && hasMinRole('EDITOR')) || firebaseManagerOrAbove;
  const isAdminOrOwner = (hasD1Admin && hasMinRole('ADMIN')) || firebaseAdminOrOwner;

  const displayName = sessionUser?.fullName || sessionUser?.username || firebaseActor?.displayName || 'Admin';
  const displayEmail = sessionUser?.email || firebaseActor?.email || '';
  const displayRole = sessionUser?.role || firebaseActor?.role || 'STAFF';

  const criticalAlerts = liveAlerts.filter((a) => a.severity === 'critical').length;

  const securityItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    {
      id: 'dashboard',
      label: 'แดชบอร์ดความปลอดภัย',
      icon: <ShieldCheck className="h-4 w-4" />,
      visible: canViewRbac,
    },
    {
      id: 'users',
      label: 'จัดการสมาชิก & RBAC',
      icon: <Users className="h-4 w-4" />,
      visible: hasD1Admin && (canManageUsers || hasMinRole('MANAGER')),
    },
    {
      id: 'roles',
      label: 'บทบาท (7 Roles)',
      icon: <Shield className="h-4 w-4" />,
      visible: canManageRoles && hasMinRole('ADMIN'),
    },
    {
      id: 'permissions',
      label: 'ตารางสิทธิ์ (Matrix)',
      icon: <KeyRound className="h-4 w-4" />,
      visible: canManageRoles && hasMinRole('ADMIN'),
    },
    {
      id: 'audit-logs',
      label: 'Audit Logs',
      icon: <ShieldAlert className="h-4 w-4" />,
      visible: canViewAudit,
    },
    {
      id: 'settings',
      label: 'ตั้งค่าระบบ & 2FA',
      icon: <Settings className="h-4 w-4" />,
      visible: canManageSettings,
    },
  ];

  const costingItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
    badge?: number;
  }> = [
    {
      id: 'analytics',
      label: isManagerOrAbove ? 'วิเคราะห์กำไร & ต้นทุน' : 'บันทึกยอดขายรายวัน',
      icon: <BarChart3 className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'ingredients',
      label: 'จัดการวัตถุดิบ',
      icon: <UtensilsCrossed className="h-4 w-4" />,
      visible: isManagerOrAbove,
    },
    {
      id: 'recipes',
      label: 'คำนวณสูตร & ราคาขาย',
      icon: <Calculator className="h-4 w-4" />,
      visible: isManagerOrAbove,
    },
    {
      id: 'budgets',
      label: 'งบประมาณ & จัดซื้อ',
      icon: <Wallet className="h-4 w-4" />,
      visible: isManagerOrAbove,
    },
    {
      id: 'alerts',
      label: 'แจ้งเตือนอัจฉริยะ',
      icon: <Bell className="h-4 w-4" />,
      visible: isManagerOrAbove,
      badge: liveAlerts.length > 0 ? liveAlerts.length : undefined,
    },
  ];

  const catalogItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    {
      id: 'catalog-dashboard',
      label: 'ภาพรวมคลังเมนู',
      icon: <LayoutDashboard className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'products',
      label: 'จัดการเมนูอาหาร',
      icon: <Package className="h-4 w-4" />,
      visible: isEditorOrAbove || hasLegacyStaff,
    },
    {
      id: 'categories',
      label: 'จัดการหมวดหมู่',
      icon: <FolderTree className="h-4 w-4" />,
      visible: isEditorOrAbove || hasLegacyStaff,
    },
    {
      id: 'promotions',
      label: 'โปรโมชั่น',
      icon: <Tag className="h-4 w-4" />,
      visible: isManagerOrAbove || isEditorOrAbove,
    },
    {
      id: 'menu-images',
      label: 'สตูดิโอภาพเมนู',
      icon: <Camera className="h-4 w-4" />,
      visible: isManagerOrAbove || isEditorOrAbove,
    },
    {
      id: 'images',
      label: 'จัดการรูปภาพ',
      icon: <ImageIcon className="h-4 w-4" />,
      visible: isManagerOrAbove || isEditorOrAbove,
    },
    {
      id: 'import',
      label: 'นำเข้า Excel / CSV',
      icon: <Upload className="h-4 w-4" />,
      visible: isAdminOrOwner,
    },
    {
      id: 'export',
      label: 'ส่งออกข้อมูล',
      icon: <Download className="h-4 w-4" />,
      visible: (hasD1Admin && hasPermission('export')) || hasLegacyStaff,
    },
    {
      id: 'staff-firebase',
      label: 'สิทธิ์ทีมงาน Firebase',
      icon: <Users className="h-4 w-4" />,
      visible: hasLegacyStaff,
    },
    {
      id: 'activity-logs',
      label: 'ประวัติคลังเมนู',
      icon: <History className="h-4 w-4" />,
      visible: isManagerOrAbove && hasLegacyStaff,
    },
  ];

  const allItems = [...securityItems, ...costingItems, ...catalogItems];

  const handleSelectTab = (tab: string) => {
    const normalized = tab === 'logs' ? 'activity-logs' : tab;
    const target = VALID_TABS.has(normalized as AdminTab) ? normalized : 'dashboard';
    navigate(`/admin/${target}`);
    setMobileMenuOpen(false);
  };

  const handleLogoutAll = async () => {
    await Promise.allSettled([logoutSession(), firebaseLogout()]);
    navigate('/admin/login', { replace: true });
  };

  const renderD1SessionRequiredNotice = () => (
    <div className="rounded-2xl border border-[#35E8FF]/25 bg-[#0D1220] p-8 text-center max-w-xl mx-auto mt-10 space-y-4">
      <ShieldCheck className="h-10 w-10 text-[#35E8FF] mx-auto" />
      <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
        ต้องเข้าสู่ระบบ Admin RBAC Session
      </h2>
      <p className="text-sm text-[#B7BDCC]">
        ขณะนี้คุณเข้าสู่ระบบผ่านบัญชี Firebase เจ้าของร้านอยู่ หากต้องการจัดการสมาชิก RBAC, บทบาท 7 ระดับ และ Audit Logs กรุณาเข้าสู่ระบบผ่านหน้า Admin RBAC Login
      </p>
      <div className="pt-2">
        <Link
          to="/admin/login"
          className="inline-flex items-center gap-2 rounded-xl bg-[#35E8FF] px-5 py-2.5 text-sm font-semibold text-[#080B14] hover:brightness-110"
        >
          ไปหน้า Admin RBAC Login
        </Link>
      </div>
    </div>
  );

  const renderContent = () => {
    if (D1_ONLY_TABS.has(activeTab) && !hasD1Admin) {
      return renderD1SessionRequiredNotice();
    }

    switch (activeTab) {
      case 'dashboard':
        return <AdminSecurityDashboardPanel onNavigateRoute={handleSelectTab} />;
      case 'users':
        return <AdminRbacUsersPanel />;
      case 'roles':
        return <AdminRolesPanel />;
      case 'permissions':
        return <AdminPermissionsMatrixPanel />;
      case 'audit-logs':
        return <AdminAuditLogsPanel />;
      case 'settings':
        return <AdminSecuritySettingsPanel />;
      case 'analytics':
        return <AdminProfitAnalyticsPanel onNavigateTab={handleSelectTab} />;
      case 'ingredients':
        return <AdminIngredientsPanel />;
      case 'recipes':
        return <AdminRecipesPanel />;
      case 'budgets':
        return <AdminBudgetsPanel />;
      case 'alerts':
        return <AdminAlertsPanel />;
      case 'catalog-dashboard':
        return <AdminDashboardOverview onNavigateTab={handleSelectTab} />;
      case 'products':
        return <AdminProductsPanel />;
      case 'categories':
        return <AdminCategoriesPanel />;
      case 'promotions':
        return <AdminPromotionsPanel />;
      case 'menu-images':
        return <AdminMenuImageStudioPanel />;
      case 'images':
        return <AdminImagesPanel />;
      case 'import':
        return <AdminImportPanel />;
      case 'export':
        return <AdminExportPanel />;
      case 'staff-firebase':
        return <LegacyFirebaseStaffPanel />;
      case 'activity-logs':
        return <AdminActivityLogsPanel />;
    }
  };

  const mobileBottomItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = hasD1Admin
    ? [
        { id: 'dashboard', label: 'ภาพรวม', icon: <ShieldCheck className="h-5 w-5" /> },
        { id: 'users', label: 'สมาชิก', icon: <Users className="h-5 w-5" /> },
        { id: 'products', label: 'เมนู', icon: <Package className="h-5 w-5" /> },
        { id: 'analytics', label: 'กำไร', icon: <BarChart3 className="h-5 w-5" /> },
        {
          id: 'audit-logs',
          label: 'Audit',
          icon: <ShieldAlert className="h-5 w-5" />,
        },
      ]
    : [
        { id: 'analytics', label: 'กำไร', icon: <BarChart3 className="h-5 w-5" /> },
        { id: 'products', label: 'เมนู', icon: <Package className="h-5 w-5" /> },
        { id: 'recipes', label: 'สูตร', icon: <Calculator className="h-5 w-5" /> },
        {
          id: 'alerts',
          label: 'แจ้งเตือน',
          icon: <Bell className="h-5 w-5" />,
          badge: liveAlerts.length > 0 ? liveAlerts.length : undefined,
        },
      ];

  const visibleSecurityItems = securityItems.filter((i) => i.visible);

  return (
    <div className="min-h-screen bg-[#080B14] loft-spark-backdrop text-[#F4F1EA] flex relative overflow-x-clip">
      {/* Subtle Ambient Neon Spark Dots */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <span className="loft-spark-dot absolute top-20 left-[18%] h-1.5 w-1.5 rounded-full bg-[#35E8FF]/60 blur-[1px]" />
        <span
          className="loft-spark-dot absolute top-44 right-[12%] h-2 w-2 rounded-full bg-[#A56BFF]/50 blur-[1px]"
          style={{ animationDelay: '1.8s' }}
        />
        <span
          className="loft-spark-dot absolute bottom-32 left-[42%] h-1.5 w-1.5 rounded-full bg-[#F4C76A]/50 blur-[1px]"
          style={{ animationDelay: '3.2s' }}
        />
      </div>

      {/* Desktop Sidebar (268px) */}
      <aside className="hidden lg:flex w-[268px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0D1220]/95 backdrop-blur-xl z-10">
        <div className="h-16 px-5 flex items-center justify-between gap-2 border-b border-[#FF2E93]/20">
          <Link
            to="/"
            className="font-display text-base font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign whitespace-nowrap truncate"
          >
            LOFT BAR RAMA 5
          </Link>
          <span className="font-mono-tabular text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#35E8FF]/15 text-[#35E8FF] shrink-0">
            {displayRole}
          </span>
        </div>

        <nav aria-label="Admin sidebar" className="flex-1 overflow-y-auto p-3 space-y-5">
          {visibleSecurityItems.length > 0 && (
            <div>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7C8499]">
                Auth, RBAC &amp; Security
              </p>
              <div className="space-y-1">
                {visibleSecurityItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === item.id
                        ? 'bg-[#FF2E93] text-white font-semibold'
                        : 'text-[#B7BDCC] hover:text-[#F4F1EA] hover:bg-white/[0.05]'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7C8499]">
              Smart Cost &amp; Budget
            </p>
            <div className="space-y-1">
              {costingItems
                .filter((i) => i.visible)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === item.id
                        ? 'bg-[#35E8FF] text-[#080B14] font-semibold'
                        : 'text-[#B7BDCC] hover:text-[#F4F1EA] hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`font-mono-tabular text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                          activeTab === item.id
                            ? 'bg-[#080B14]/20 text-[#080B14]'
                            : criticalAlerts > 0
                              ? 'bg-[#FF5577]/20 text-[#FF5577]'
                              : 'bg-[#F4C76A]/20 text-[#F4C76A]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
            </div>
          </div>

          <div>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7C8499]">
              เมนูและระบบร้าน
            </p>
            <div className="space-y-1">
              {catalogItems
                .filter((i) => i.visible)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === item.id
                        ? 'bg-[#F4C76A] text-[#080B14] font-semibold'
                        : 'text-[#B7BDCC] hover:text-[#F4F1EA] hover:bg-white/[0.05]'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-white/[0.08] space-y-2.5">
          <div className="px-2">
            <p className="text-xs font-medium text-[#F4F1EA] truncate">{displayName}</p>
            <p className="text-[11px] text-[#7C8499] truncate">{displayEmail}</p>
          </div>
          <Link
            to="/menu"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#35E8FF] hover:bg-white/[0.05]"
          >
            <span>ดูหน้าเมนูลูกค้า</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void handleLogoutAll()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#FF5577] hover:bg-[#FF5577]/10 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#080B14]/88 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนูผู้ดูแลระบบทั้งหมด"
              className="lg:hidden p-2 rounded-lg text-[#F4F1EA] hover:bg-white/[0.06] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BackButton
              fallbackTo="/"
              className="min-h-[36px] px-3 py-1.5 text-xs sm:text-sm"
            />
            <span className="text-xs sm:text-sm text-[#B7BDCC] truncate">
              LOFT BAR Rama 5 /{' '}
              <strong className="text-[#F4F1EA]">
                {allItems.find((i) => i.id === activeTab)?.label ?? 'Admin'}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {sessionUser?.totpEnabled && (
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-[#35D99A]">
                <ShieldCheck className="h-3.5 w-3.5" />
                2FA
              </span>
            )}
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 text-xs text-[#35E8FF] hover:underline whitespace-nowrap"
            >
              <span className="hidden sm:inline">เปิดหน้าเมนูลูกค้า</span>
              <span className="sm:hidden">หน้าเว็บ</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 lg:p-10 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          <Suspense
            fallback={
              <div className="min-h-[40vh] flex items-center justify-center text-sm text-[#B7BDCC]">
                กำลังโหลดข้อมูลผู้ดูแลระบบ...
              </div>
            }
          >
            {renderContent()}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0D1220]/95 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-around px-1"
      >
        {mobileBottomItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[10px] font-medium cursor-pointer ${
                isActive ? 'text-[#35E8FF]' : 'text-[#7C8499]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="absolute top-2 right-1/4 font-mono-tabular text-[9px] font-bold bg-[#FF5577] text-white rounded-full px-1 leading-tight">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Menu Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 lg:hidden bg-[#080B14]/95 backdrop-blur-xl flex flex-col"
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#FF2E93]/20">
            <span className="font-display text-base font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign">
              LOFT BAR RAMA 5 · {displayRole}
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-[#F4F1EA] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            {allItems
              .filter((item) => item.visible)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#35E8FF] text-[#080B14] font-semibold'
                      : 'text-[#F4F1EA]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
          </nav>
          <div className="p-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => void handleLogoutAll()}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#FF5577]/15 text-sm text-[#FF5577] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
