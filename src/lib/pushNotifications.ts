import { supabase } from './supabase'

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64  = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw     = atob(base64)
  const arr     = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i)
  return arr.buffer
}

export async function requestPushPermission(profileId: string): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false
  if (!VAPID_PUBLIC_KEY) {
    console.warn('VITE_VAPID_PUBLIC_KEY not set — push notifications disabled')
    return false
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false

  const reg = await navigator.serviceWorker.ready
  const existing = await reg.pushManager.getSubscription()
  const sub = existing ?? await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
  })

  const key  = sub.getKey('p256dh')
  const auth = sub.getKey('auth')

  await supabase.from('push_subscriptions').upsert({
    profile_id: profileId,
    endpoint:   sub.endpoint,
    p256dh:     btoa(String.fromCharCode(...new Uint8Array(key!))),
    auth:       btoa(String.fromCharCode(...new Uint8Array(auth!))),
  }, { onConflict: 'profile_id,endpoint' })

  return true
}

export async function unsubscribePush(profileId: string): Promise<void> {
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) {
    await supabase.from('push_subscriptions')
      .delete()
      .eq('profile_id', profileId)
      .eq('endpoint', sub.endpoint)
    await sub.unsubscribe()
  }
}
