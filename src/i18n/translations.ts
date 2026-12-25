import type { LocaleCode } from '../types/gymos.ts';

export const TRANSLATIONS: Record<
  LocaleCode,
  {
    brandTagline: string;
    signInHeading: string;
    signInSubheading: string;
    signInWithGoogle: string;
    signingIn: string;
    signOut: string;
    languageLabel: string;
    previewBannerTitle: string;
    previewBannerDetail: string;
    returnToSuperAdmin: string;
    switchToGymAdminView: string;
    accessDeniedTitle: string;
    accessDeniedDesc: string;
    backToAuthorizedPortal: string;
    onboardingTitle: string;
    onboardingSubtitle: string;
    gymNameLabel: string;
    branchNameLabel: string;
    branchCodeLabel: string;
    cityLabel: string;
    stateLabel: string;
    phoneLabel: string;
    createGymWorkspace: string;
    creatingWorkspace: string;
    superAdminPortal: string;
    gymAdminPortal: string;
    phase0FoundationBadge: string;
    superNav: {
      overview: string;
      organizations: string;
      subscriptions: string;
      payments: string;
      analytics: string;
      support: string;
      integrations: string;
      settings: string;
      auditLogs: string;
    };
    gymNav: {
      dashboard: string;
      members: string;
      memberships: string;
      leads: string;
      attendance: string;
      billing: string;
      expenses: string;
      staff: string;
      classes: string;
      equipment: string;
      reports: string;
      branches: string;
      automations: string;
      settings: string;
    };
  }
> = {
  en: {
    brandTagline: 'One Platform. Every Gym Operation.',
    signInHeading: 'Sign in to GymOS',
    signInSubheading:
      'Role-verified access for GymOS Platform Owners and subscribed Gym Administrators.',
    signInWithGoogle: 'Continue with Google',
    signingIn: 'Verifying session...',
    signOut: 'Sign out',
    languageLabel: 'Language',
    previewBannerTitle: 'DEMO SANDBOX',
    previewBannerDetail:
      'Interactive demo CRUD enabled locally. Real customer data, payments, WhatsApp & biometrics are untouched.',
    returnToSuperAdmin: 'Return to Super Admin Portal',
    switchToGymAdminView: 'Switch to Gym Admin View',
    accessDeniedTitle: 'Access Denied (403)',
    accessDeniedDesc:
      'Your verified account role does not permit access to this portal or tenant resource.',
    backToAuthorizedPortal: 'Go to authorized portal',
    onboardingTitle: 'Set up your Gym Workspace',
    onboardingSubtitle:
      'Register your gym organization and primary branch on a 14-day Trial workspace.',
    gymNameLabel: 'Gym / Club Name',
    branchNameLabel: 'Primary Branch Name',
    branchCodeLabel: 'Branch Code',
    cityLabel: 'City',
    stateLabel: 'State',
    phoneLabel: 'Business Phone',
    createGymWorkspace: 'Create Gym Workspace',
    creatingWorkspace: 'Provisioning workspace...',
    superAdminPortal: 'Platform Owner Console',
    gymAdminPortal: 'Gym Operations Console',
    phase0FoundationBadge: 'Phase 0 Foundation',
    superNav: {
      overview: 'Overview',
      organizations: 'Organizations',
      subscriptions: 'Subscriptions',
      payments: 'Payments',
      analytics: 'Analytics',
      support: 'Support',
      integrations: 'Integrations',
      settings: 'Platform Settings',
      auditLogs: 'Audit Logs',
    },
    gymNav: {
      dashboard: 'Dashboard',
      members: 'Members',
      memberships: 'Memberships',
      leads: 'Leads',
      attendance: 'Attendance',
      billing: 'Billing',
      expenses: 'Expenses',
      staff: 'Staff',
      classes: 'Classes',
      equipment: 'Equipment',
      reports: 'Reports',
      branches: 'Branches',
      automations: 'Automations',
      settings: 'Settings',
    },
  },
  hi: {
    brandTagline: 'एक प्लेटफ़ॉर्म। जिम का हर संचालन।',
    signInHeading: 'GymOS में साइन इन करें',
    signInSubheading:
      'GymOS प्लेटफ़ॉर्म ओनर और रजिस्टर्ड जिम एडमिन के लिए सुरक्षित भूमिका-आधारित लॉगिन।',
    signInWithGoogle: 'Google के साथ जारी रखें',
    signingIn: 'सत्र सत्यापित हो रहा है...',
    signOut: 'साइन आउट',
    languageLabel: 'भाषा',
    previewBannerTitle: 'डेमो सैंडबॉक्स (DEMO SANDBOX)',
    previewBannerDetail:
      'लोकल डेमो CRUD सक्रिय है। वास्तविक ग्राहक डेटा, भुगतान, WhatsApp और बायोमेट्रिक पूरी तरह सुरक्षित हैं।',
    returnToSuperAdmin: 'सुपर एडमिन पोर्टल पर लौटें',
    switchToGymAdminView: 'जिम एडमिन व्यू देखें',
    accessDeniedTitle: 'पहुँच अस्वीकृत (403)',
    accessDeniedDesc:
      'आपकी सत्यापित भूमिका इस पोर्टल या संसाधन तक पहुँच की अनुमति नहीं देती है।',
    backToAuthorizedPortal: 'अधिकृत पोर्टल पर जाएं',
    onboardingTitle: 'अपना जिम कार्यक्षेत्र सेट करें',
    onboardingSubtitle:
      '14-दिन के ट्रायल कार्यक्षेत्र के साथ अपना जिम संगठन और मुख्य शाखा पंजीकृत करें।',
    gymNameLabel: 'जिम / क्लब का नाम',
    branchNameLabel: 'मुख्य शाखा का नाम',
    branchCodeLabel: 'शाखा कोड',
    cityLabel: 'शहर',
    stateLabel: 'राज्य',
    phoneLabel: 'फ़ोन नंबर',
    createGymWorkspace: 'जिम कार्यक्षेत्र बनाएँ',
    creatingWorkspace: 'कार्यक्षेत्र तैयार हो रहा है...',
    superAdminPortal: 'प्लेटफ़ॉर्म ओनर कंसोल',
    gymAdminPortal: 'जिम संचालन कंसोल',
    phase0FoundationBadge: 'फ़ेज़ 0 फाउंडेशन',
    superNav: {
      overview: 'अवलोकन',
      organizations: 'संगठन',
      subscriptions: 'सब्सक्रिप्शन',
      payments: 'भुगतान',
      analytics: 'एनालिटिक्स',
      support: 'सपोर्ट',
      integrations: 'इंटीग्रेशन',
      settings: 'प्लेटफ़ॉर्म सेटिंग्स',
      auditLogs: 'ऑडिट लॉग्स',
    },
    gymNav: {
      dashboard: 'डैशबोर्ड',
      members: 'सदस्य',
      memberships: 'मेंबरशिप',
      leads: 'लीड्स',
      attendance: 'उपस्थिति',
      billing: 'बिलिंग',
      expenses: 'खर्च',
      staff: 'स्टाफ',
      classes: 'क्लासेस',
      equipment: 'उपकरण',
      reports: 'रिपोर्ट्स',
      branches: 'शाखाएँ',
      automations: 'ऑटोमेशन',
      settings: 'सेटिंग्स',
    },
  },
};
