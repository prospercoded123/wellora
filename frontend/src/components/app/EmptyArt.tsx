import emptyBox from '@/assets/illustrations/empty-box.webp'

/** The dashboard's "nothing here" picture. Decorative: the words beside it say what's empty. */
export default function EmptyArt({ className = '' }: { className?: string }) {
  return <img src={emptyBox} alt="" width={420} height={398} className={`h-auto w-full ${className}`} />
}
