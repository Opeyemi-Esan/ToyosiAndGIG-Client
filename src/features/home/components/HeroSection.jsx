// import { Link } from 'react-router-dom'
// import Button from '../../../shared/components/Button'
// import Reveal from '../../../shared/components/Reveal'
// import { SITE } from '../../../shared/constants/site'
// import heroMp4 from '../../../assets/video/hero.mp4'
// import heroWebm from '../../../assets/video/hero.webm'
// import heroPoster from '../../../assets/images/hero-poster.jpg'

// export default function HeroSection() {
//   return (
//     <section
//       className="relative isolate flex min-h-[93svh] items-center overflow-hidden bg-ink bg-cover bg-center text-white"
//       style={{ backgroundImage: `url(${heroPoster})` }}
//     >
//       <video
//         className="absolute inset-0 -z-20 h-full w-full object-cover motion-reduce:hidden"
//         autoPlay
//         muted
//         loop
//         playsInline
//         preload="metadata"
//         poster={heroPoster}
//         aria-hidden="true"
//         tabIndex={-1}
//       >
//         <source src={heroWebm} type="video/webm" />
//         <source src={heroMp4} type="video/mp4" />
//       </video>

//       <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/60 to-ink/40" />

//       <div className="container-x py-24 text-center sm:py-32">
//         <Reveal as="p" from="down" className="text-sm font-semibold uppercase tracking-[0.3em] text-brand-400">
//           Live music
//         </Reveal>
//         <Reveal as="h1" from="left" delay={150} className="mt-4 text-4xl font-extrabold tracking-tight drop-shadow sm:text-6xl lg:text-7xl">
//           {SITE.heroname}
//         </Reveal>
//         <Reveal as="p" from="right" delay={300} className="mx-auto mt-5 max-w-xl text-base text-stone-200 sm:text-xl">
//           {SITE.tagline}
//         </Reveal>
//         <Reveal from="up" delay={450} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
//           <Button as={Link} to="/book" size="lg" className="w-full sm:w-auto">
//             Book now
//           </Button>
//           <Button as={Link} to="/music" variant="light" size="lg" className="w-full sm:w-auto">
//             Listen to our music
//           </Button>
//         </Reveal>
//       </div>
//     </section>
//   )
// }



import { useRef } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../shared/components/Button'
import Reveal from '../../../shared/components/Reveal'
import { SITE } from '../../../shared/constants/site'
import heroMp4 from '../../../assets/video/hero.mp4'
import heroVideo from '../../../assets/video/heroVideo.mp4'
import heroWebm from '../../../assets/video/hero.webm'
import heroPoster from '../../../assets/images/hero-poster.jpg'

const NAV_HEIGHT = 88 // 5.5rem: the floating navbar's total height

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" />
  </svg>
)

const MusicIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </svg>
)

// "Toyosi & Gang In Groove" -> "Toyosi & Gang" / "In" + gold "Groove" (falls back to one line + gold last word)
function HeroTitle({ text }) {
  const [first, second] = text.split(/\s+(?=In\b)/)
  const lastWord = (s) => {
    const i = s.lastIndexOf(' ')
    return i === -1 ? ['', s] : [s.slice(0, i + 1), s.slice(i + 1)]
  }

  if (second) {
    const [head, tail] = lastWord(second)
    return (
      <>
        {first}
        <br />
        {head}
        <span className="text-brand-400">{tail}</span>
      </>
    )
  }
  const [head, tail] = lastWord(text)
  return (
    <>
      {head}
      <span className="text-brand-400">{tail}</span>
    </>
  )
}

export default function HeroSection() {
  const sectionRef = useRef(null)

  // Scrolls to the end of the hero, leaving the next section just below the floating navbar
  function scrollDown() {
    const el = sectionRef.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const top = window.scrollY + el.getBoundingClientRect().bottom - NAV_HEIGHT
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section
      ref={sectionRef}
      // -mt pulls the hero up behind the floating navbar; pt gives the content the same room back
      className="relative isolate -mt-[5.5rem] flex min-h-svh items-center overflow-hidden bg-ink bg-cover bg-center pt-[5.5rem] text-white"
      style={{ backgroundImage: `url(${heroPoster})` }}
    >
      <video
        className="absolute inset-0 -z-20 h-full w-full object-cover motion-reduce:hidden"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={heroPoster}
        aria-hidden="true"
        tabIndex={-1}
      >
        <source src={heroVideo} type="video/mp4" />
        <source src={heroVideo} type="video/mp4" />
      </video>

      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/60 to-ink/40" />
      {/* Extra shade on the left so the text stays readable over any frame of the video */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-ink/70 via-ink/25 to-transparent" />

      <div className="mx-auto w-full max-w-352 px-6 pb-32 pt-16 text-left sm:px-12 sm:pb-36">
        <Reveal as="p" from="down" className="flex items-center gap-4 text-sm font-semibold uppercase tracking-[0.3em] text-brand-400">
          Live music
          <span aria-hidden="true" className="h-px w-24 bg-linear-to-r from-brand-400 to-transparent sm:w-40" />
        </Reveal>
        <Reveal as="h1" from="left" delay={150} className="mt-4 text-4xl font-extrabold tracking-tight drop-shadow sm:text-6xl lg:text-7xl">
          <HeroTitle text={SITE.heroname} />
        </Reveal>
        <Reveal as="p" from="right" delay={300} className="mt-5 max-w-xl text-base text-stone-200 sm:text-xl">
          {SITE.tagline}
        </Reveal>
        <Reveal from="up" delay={450} className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Button as={Link} to="/book" size="lg" className="w-full rounded-full! sm:w-auto">
            <PlayIcon /> Book now
          </Button>
          <Button as={Link} to="/music" variant="light" size="lg" className="w-full rounded-full! sm:w-auto">
            <MusicIcon /> Listen to our music
          </Button>
        </Reveal>
      </div>

      {/* Scroll to the end of the hero */}
      <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-5 sm:bottom-8">
        <span aria-hidden="true" className="h-px w-20 bg-linear-to-r from-transparent to-white/40 sm:w-40" />
        <button
          type="button"
          onClick={scrollDown}
          aria-label="Scroll down"
          className="grid h-14 w-10 cursor-pointer place-items-center rounded-full border border-white/70 text-white transition hover:border-brand-400 hover:text-brand-400"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 animate-bounce motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </button>
        <span aria-hidden="true" className="h-px w-20 bg-linear-to-l from-transparent to-white/40 sm:w-40" />
      </div>
    </section>
  )
}