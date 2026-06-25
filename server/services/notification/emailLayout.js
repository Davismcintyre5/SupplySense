const emailLayout = ({ content, title = 'SupplySense' }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; background: #f1f5f9; color: #1e293b; line-height: 1.6; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,.06); }
    .header { background: linear-gradient(135deg, #1e3a8a, #2563eb); padding: 28px 32px; text-align: center; }
    .header h1 { color: #fff; font-size: 1.5rem; font-weight: 700; }
    .body { padding: 32px; }
    .footer { background: #f8fafc; padding: 20px 32px; text-align: center; font-size: .8rem; color: #94a3b8; border-top: 1px solid #e2e8f0; }
    .footer a { color: #2563eb; text-decoration: none; }
    .btn { display: inline-block; background: #2563eb; color: #fff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: .95rem; margin: 16px 0; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .highlight { color: #2563eb; font-weight: 600; }
    .warning { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 18px; border-radius: 0 8px 8px 0; margin: 16px 0; font-size: .9rem; }
    .success { background: #f0fdf4; border-left: 4px solid #10b981; padding: 14px 18px; border-radius: 0 8px 8px 0; margin: 16px 0; font-size: .9rem; }
    .danger { background: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 18px; border-radius: 0 8px 8px 0; margin: 16px 0; font-size: .9rem; }
  </style>
</head>
<body style="padding: 30px 16px;">
  <div class="container">
    <div class="header"><h1>SupplySense</h1></div>
    <div class="body">${content}</div>
    <div class="footer">
      <p>SupplySense Systems &middot; AI-Powered Supply Chain Intelligence</p>
      <p>Need help? Contact <a href="mailto:support@supplysense.com">support@supplysense.com</a></p>
      <p style="margin-top:8px;">&copy; ${new Date().getFullYear()} SupplySense Systems. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

export default emailLayout;