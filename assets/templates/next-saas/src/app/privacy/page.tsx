export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 760, margin: '64px auto', padding: '0 24px', fontFamily: 'system-ui, sans-serif', lineHeight: 1.6 }}>
      <h1>Privacy Policy</h1>
      <p>{{brand}} respects your privacy. Replace this template with your finalized privacy policy before accepting payments.</p>
      <p>Contact: <a href="mailto:support@{{domain}}">support@{{domain}}</a></p>
    </main>
  );
}
