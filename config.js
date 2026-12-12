// إعدادات الموقع. مفتاح anon هو مفتاح عام مصمم ليظهر في المتصفح، فلا مشكلة في رفعه.
// لا تضع هنا أبداً مفتاح service_role.
window.HZ_CONFIG = {
  SUPABASE_URL: "https://fluaovlrsjzevazfxpck.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_C39AzRxqFdN0yVOuFxDesA_iuQdUULI",
  BANKAK: { account: "رقم حساب بنكك للموقع", name: "اسم صاحب الحساب" },
  FAWRY:  { account: "رقم فوري للموقع", name: "اسم صاحب الحساب" },
  WHATSAPP: "09XXXXXXXX",
  CONTACT_EMAIL: "info@example.com",
  // مفتاح Cloudflare Turnstile العام (Site Key) لحماية التسجيل من الحسابات الوهمية.
  // اتركه فارغاً حتى تفعّل Captcha في Supabase بنفس الخدمة، وإلا سيفشل الدخول.
  TURNSTILE_SITE_KEY: ""
};
