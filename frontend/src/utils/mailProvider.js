const PROVIDER_MAP = {
  'gmail.com': { label: 'Open Gmail', url: 'https://mail.google.com' },
  'googlemail.com': { label: 'Open Gmail', url: 'https://mail.google.com' },
  'outlook.com': { label: 'Open Outlook', url: 'https://outlook.live.com/mail' },
  'hotmail.com': { label: 'Open Outlook', url: 'https://outlook.live.com/mail' },
  'live.com': { label: 'Open Outlook', url: 'https://outlook.live.com/mail' },
  'msn.com': { label: 'Open Outlook', url: 'https://outlook.live.com/mail' },
  'yahoo.com': { label: 'Open Yahoo Mail', url: 'https://mail.yahoo.com' },
  'ymail.com': { label: 'Open Yahoo Mail', url: 'https://mail.yahoo.com' },
  'icloud.com': { label: 'Open iCloud Mail', url: 'https://www.icloud.com/mail' },
  'me.com': { label: 'Open iCloud Mail', url: 'https://www.icloud.com/mail' },
  'proton.me': { label: 'Open Proton Mail', url: 'https://mail.proton.me' },
  'protonmail.com': { label: 'Open Proton Mail', url: 'https://mail.proton.me' },
};

export function getMailProvider(email) {
  const domain = (email || '').split('@')[1]?.trim().toLowerCase() || '';
  return PROVIDER_MAP[domain] || { label: 'Open my email app', url: 'mailto:' };
}
