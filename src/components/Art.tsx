import { art, type ArtName } from '../assets/art'

/**
 * A hand-painted illustration (transparent background). In dark mode it sits on a cream card (see index.css).
 */
export function Art({ name, className = '', alt = '' }: { name: ArtName; className?: string; alt?: string }) {
  return (
    <div className={`art ${className}`}>
      <img src={art[name]} alt={alt} className="block h-auto w-full" draggable={false} />
    </div>
  )
}
