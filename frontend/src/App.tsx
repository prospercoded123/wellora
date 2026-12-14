import { useEffect, useState, type ReactNode } from 'react'
import ClosingCta from '@/components/ClosingCta'
import Faq from '@/components/faq/Faq'
import Footer from '@/components/Footer'
import ForPractitioners from '@/components/ForPractitioners'
import Hero from '@/components/Hero'
import HowItWorks from '@/components/how-it-works/HowItWorks'
import MeetPractitioners from '@/components/MeetPractitioners'
import PolicyPage from '@/components/policy/PolicyPage'
import Pricing from '@/components/Pricing'
import PrivacyPromise from '@/components/PrivacyPromise'
import Verification from '@/components/Verification'
import WhoYouCanSee from '@/components/WhoYouCanSee'
import { privacyPolicy } from '@/data/policies/privacyPolicy'
import { refundPolicy } from '@/data/policies/refundPolicy'
import { terms } from '@/data/policies/terms'
import { matchPractitionerPath } from '@/lib/booking-routes'
import { currentPath, ROUTES, type Route } from '@/lib/routes'
import { directory } from '@/data/directory'
import AppHomePage from '@/pages/app/AppHomePage'
import AppSectionPage from '@/pages/app/AppSectionPage'
import MessagesPage from '@/pages/app/MessagesPage'
import SessionsPage from '@/pages/app/SessionsPage'
import LogInPage from '@/pages/auth/LogInPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import SignUpPage from '@/pages/auth/SignUpPage'
import DirectoryPage from '@/pages/DirectoryPage'
import BookingPage from '@/pages/app/BookingPage'
import FindPage from '@/pages/app/FindPage'
import ProfilePage from '@/pages/ProfilePage'
import CrisisPage from '@/pages/CrisisPage'
import HelpPage from '@/pages/HelpPage'
import NotFoundPage from '@/pages/NotFoundPage'
import PractitionersPage from '@/pages/PractitionersPage'
import PricingPage from '@/pages/PricingPage'
import RankPage from '@/pages/RankPage'
import StartPage from '@/pages/start/StartPage'
import VerifyPage from '@/pages/VerifyPage'

function HomePage() {
  return (
    <>
      <main>
        <Hero />
        <Verification />
        <MeetPractitioners />
        <HowItWorks />
        <WhoYouCanSee />
        <PrivacyPromise />
        <Pricing />
        <Faq />
        <ForPractitioners />
        <ClosingCta />
      </main>
      <Footer />
    </>
  )
}

// Pages by path, with their tab titles. No router yet; an unknown path shows the 404 page.
const pages: Record<Route, { title: string; element: ReactNode }> = {
  [ROUTES.home]: { title: 'Wellora', element: <HomePage /> },
  [ROUTES.crisis]: { title: 'Crisis help | Wellora', element: <CrisisPage /> },
  [ROUTES.howWeVerify]: { title: 'How we verify | Wellora', element: <VerifyPage /> },
  [ROUTES.howWeRank]: { title: 'How we rank | Wellora', element: <RankPage /> },
  [ROUTES.pricing]: { title: 'Pricing | Wellora', element: <PricingPage /> },
  [ROUTES.practitioners]: { title: 'Find a practitioner | Wellora', element: <DirectoryPage /> },
  [ROUTES.forPractitioners]: { title: 'For practitioners | Wellora', element: <PractitionersPage /> },
  [ROUTES.help]: { title: 'Help and support | Wellora', element: <HelpPage /> },
  [ROUTES.privacy]: { title: 'Privacy policy | Wellora', element: <PolicyPage policy={privacyPolicy} /> },
  [ROUTES.terms]: { title: 'Terms of service | Wellora', element: <PolicyPage policy={terms} /> },
  [ROUTES.refunds]: { title: 'Refund policy | Wellora', element: <PolicyPage policy={refundPolicy} /> },
  [ROUTES.app]: { title: 'Home | Wellora', element: <AppHomePage /> },
  [ROUTES.find]: { title: 'Find | Wellora', element: <FindPage /> },
  [ROUTES.sessions]: { title: 'Sessions | Wellora', element: <SessionsPage /> },
  [ROUTES.messages]: { title: 'Messages | Wellora', element: <MessagesPage /> },
  [ROUTES.settings]: { title: 'Settings | Wellora', element: <AppSectionPage title="Settings" /> },
  [ROUTES.start]: { title: 'Find your fit | Wellora', element: <StartPage /> },
  [ROUTES.signUp]: { title: 'Sign up | Wellora', element: <SignUpPage /> },
  [ROUTES.logIn]: { title: 'Log in | Wellora', element: <LogInPage /> },
  [ROUTES.resetPassword]: { title: 'Reset your password | Wellora', element: <ResetPasswordPage /> },
}

const notFound = { title: 'Page not found | Wellora', element: <NotFoundPage /> }

const isRoute = (path: string): path is Route => path in pages

/** A profile or booking page for a practitioner we know, or null for any other path. */
function practitionerPage(path: string) {
  const match = matchPractitionerPath(path)
  const person = match && directory.find(p => p.id === match.id)
  if (!match || !person) return null
  return match.booking
    ? { title: `Book ${person.name} | Wellora`, element: <BookingPage person={person} /> }
    : { title: `${person.name} | Wellora`, element: <ProfilePage person={person} /> }
}

export default function App() {
  const path = currentPath()
  const [page] = useState(() => practitionerPage(path) ?? (isRoute(path) ? pages[path] : notFound))

  useEffect(() => {
    document.title = page.title
    // The page renders after the browser has looked for the #anchor, so go there now.
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [page])

  return page.element
}
