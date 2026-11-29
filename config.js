// ضع قيم مشروع Supabase هنا لتفعيل المزامنة بين الأجهزة.
// القيم الفارغة = وضع تجربة محلي على هذا الجهاز فقط.
window.APP_CONFIG = {
  supabaseUrl: 'https://csnknftvueuptmdarssu.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzbmtuZnR2dWV1cHRtZGFyc3N1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MDYyNDUsImV4cCI6MjExMTQ4MjI0NX0.Vty-JHdLVmaW1kZu5fy_SOBlHS32zgyUYW04TU0iJR8',
  // Voice translation: POST {text, source, target} -> {translatedText}
  TRANSLATE_ENDPOINT: '',
  TRANSLATE_API_KEY: '',
  // LiveKit: ضع رابط المشروع ونقطة إصدار التوكن الآمنة فقط. سر LiveKit لا يوضع في الواجهة أبدًا.
  LIVEKIT_URL: '',
  LIVEKIT_TOKEN_ENDPOINT: '',
  LIVEKIT_TEST_TOKEN: ''
};
