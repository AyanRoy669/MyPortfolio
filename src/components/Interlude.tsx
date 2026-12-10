import { ScrollChoreography } from "@/components/ui/scroll-choreography"
import { Ticker } from "@/components/Ticker"
import { WORK_PHOTOS } from "@/data/media"

export function Interlude() {
  return (
    <>
      <Ticker text="/// Behind the build /// Boards /// Bugs /// Breakthroughs ///" className="bg-sun text-black" />
      <ScrollChoreography
        images={{
          topLeft: WORK_PHOTOS[0],
          topRight: WORK_PHOTOS[1],
          bottomLeft: WORK_PHOTOS[2],
          bottomRight: WORK_PHOTOS[3],
        }}
      />
    </>
  )
}