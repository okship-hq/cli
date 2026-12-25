export default function TermsPage() {
  return (
    <main style={{ maxWidth: 760, margin: '64px auto', padding: '0 24px', fontFamily: 'system-ui, sans-serif', lineHeight: 1.6 }}>
      <h1>Terms of Service</h1>
      <p>By using {{brand}}, you agree to these terms. Replace this stub with your legal terms prior to commercial launch.</p>
      <p>Contact: <a href="mailto:support@{{domain}}">support@{{domain}}</a></p>
    </main>
  );
}
