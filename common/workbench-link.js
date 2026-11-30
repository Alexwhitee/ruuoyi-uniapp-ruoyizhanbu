export function workbenchUrl(origin, entry) {
	const base = String(origin || '').trim().replace(/\/$/, '')
	// Reject credentials, paths, schemes other than HTTP(S), and query-controlled destinations.
	if (!/^https:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?$/i.test(base) && !/^http:\/\/(?:127\.0\.0\.1|localhost)(?::[0-9]{1,5})?$/i.test(base)) return ''
	return base + (entry === 'register' ? '/regist' : '/divination/index')
}
