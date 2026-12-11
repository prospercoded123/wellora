import Hero from '@/components/Hero'
import HowItWorks from '@/components/how-it-works/HowItWorks'
import MeetPractitioners from '@/components/MeetPractitioners'
import Verification from '@/components/Verification'
import WhoYouCanSee from '@/components/WhoYouCanSee'

export default function App() {
  return (
    <main>
      <Hero />
      <Verification />
      <MeetPractitioners />
      <HowItWorks />
      <WhoYouCanSee />
    </main>
  )
}
