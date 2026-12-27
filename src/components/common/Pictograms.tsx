import type { ComponentPropsWithoutRef } from 'react'
import trophySrc from '@/assets/images/pictograms/trophy.webp?no-inline'
import medalSrc from '@/assets/images/pictograms/medal.webp?no-inline'
import awardSrc from '@/assets/images/pictograms/rosette.webp?no-inline'
import graduationCapSrc from '@/assets/images/pictograms/graduation-cap.webp?no-inline'
import usersSrc from '@/assets/images/pictograms/members.webp?no-inline'
import bookOpenSrc from '@/assets/images/pictograms/open-book.webp?no-inline'
import lightbulbSrc from '@/assets/images/pictograms/lightbulb.webp?no-inline'
import sparklesSrc from '@/assets/images/pictograms/sparkles.webp?no-inline'
import handshakeSrc from '@/assets/images/pictograms/handshake.webp?no-inline'
import barChart3Src from '@/assets/images/pictograms/bar-chart.webp?no-inline'
import fileTextSrc from '@/assets/images/pictograms/paper.webp?no-inline'
import messageSquareSrc from '@/assets/images/pictograms/conference.webp?no-inline'
import bookMarkedSrc from '@/assets/images/pictograms/book.webp?no-inline'
import fileCheckSrc from '@/assets/images/pictograms/report.webp?no-inline'
import targetSrc from '@/assets/images/pictograms/target.webp?no-inline'
import atomSrc from '@/assets/images/pictograms/atom.webp?no-inline'
import networkSrc from '@/assets/images/pictograms/network.webp?no-inline'
import musicSrc from '@/assets/images/pictograms/music.webp?no-inline'
import folderSrc from '@/assets/images/pictograms/folder.webp?no-inline'
import landmarkSrc from '@/assets/images/pictograms/government.webp?no-inline'
import buildingSrc from '@/assets/images/pictograms/industry.webp?no-inline'
import schoolSrc from '@/assets/images/pictograms/university.webp?no-inline'
import briefcaseSrc from '@/assets/images/pictograms/briefcase.webp?no-inline'
import trendingUpSrc from '@/assets/images/pictograms/trend.webp?no-inline'
import checkCircleSrc from '@/assets/images/pictograms/check.webp?no-inline'
import databaseSrc from '@/assets/images/pictograms/database.webp?no-inline'
import userRoundSrc from '@/assets/images/pictograms/person.webp?no-inline'
import calendarSrc from '@/assets/images/pictograms/calendar.webp?no-inline'
import magnifierSrc from '@/assets/images/pictograms/magnifier.webp?no-inline'
import mailboxSrc from '@/assets/images/pictograms/mailbox.webp?no-inline'
import newspaperSrc from '@/assets/images/pictograms/news.webp?no-inline'
import megaphoneSrc from '@/assets/images/pictograms/notice.webp?no-inline'
import imageIconSrc from '@/assets/images/pictograms/gallery.webp?no-inline'
import mailSrc from '@/assets/images/pictograms/mail.webp?no-inline'
import phoneSrc from '@/assets/images/pictograms/phone.webp?no-inline'
import mapPinSrc from '@/assets/images/pictograms/location.webp?no-inline'

type IconProps = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'width' | 'height' | 'srcSet'> & {
  size?: number
}

// The visible silhouette is centered inside every square, including the narrow medal.
// Adjacent text supplies the label unless an icon carries information by itself.
function pictogram(name: string, src: string) {
  return function Pictogram({ size = 24, alt = '', className = '', loading, ...rest }: IconProps) {
    return (
      <img
        loading={loading} // src보다 먼저 적어야 숨은 그림을 미리 받지 않는다
        src={src}
        data-pictogram={name}
        width={size}
        height={size}
        alt={alt}
        className={`shrink-0 object-contain ${className}`}
        decoding="async"
        draggable={false}
        {...rest}
      />
    )
  }
}

export const Trophy = pictogram('trophy', trophySrc)
export const Medal = pictogram('medal', medalSrc)
export const Award = pictogram('rosette', awardSrc)
export const GraduationCap = pictogram('graduation-cap', graduationCapSrc)
export const Users = pictogram('members', usersSrc)
export const BookOpen = pictogram('open-book', bookOpenSrc)
export const Lightbulb = pictogram('lightbulb', lightbulbSrc)
export const Sparkles = pictogram('sparkles', sparklesSrc)
export const Handshake = pictogram('handshake', handshakeSrc)
export const BarChart3 = pictogram('bar-chart', barChart3Src)
export const FileText = pictogram('paper', fileTextSrc)
export const MessageSquare = pictogram('conference', messageSquareSrc)
export const BookMarked = pictogram('book', bookMarkedSrc)
export const FileCheck = pictogram('report', fileCheckSrc)
export const Target = pictogram('target', targetSrc)
export const Atom = pictogram('atom', atomSrc)
export const Network = pictogram('network', networkSrc)
export const Music = pictogram('music', musicSrc)
export const Folder = pictogram('folder', folderSrc)
export const Landmark = pictogram('government', landmarkSrc)
export const Building = pictogram('industry', buildingSrc)
export const School = pictogram('university', schoolSrc)
export const Briefcase = pictogram('briefcase', briefcaseSrc)
export const TrendingUp = pictogram('trend', trendingUpSrc)
export const CheckCircle = pictogram('check', checkCircleSrc)
export const Database = pictogram('database', databaseSrc)
export const UserRound = pictogram('person', userRoundSrc)
export const Calendar = pictogram('calendar', calendarSrc)
export const Magnifier = pictogram('magnifier', magnifierSrc)
export const Mailbox = pictogram('mailbox', mailboxSrc)
export const Newspaper = pictogram('news', newspaperSrc)
export const Megaphone = pictogram('notice', megaphoneSrc)
export const ImageIcon = pictogram('gallery', imageIconSrc)
export const Mail = pictogram('mail', mailSrc)
export const Phone = pictogram('phone', phoneSrc)
export const MapPin = pictogram('location', mapPinSrc)

// Only known heading markers get artwork. Keep Markdown and ordinary body text intact.
const markers: Record<string, [string, string]> = {
  '🔍': ['magnifier', magnifierSrc],
  '💾': ['database', databaseSrc],
  '👤': ['person', userRoundSrc],
  '🎯': ['target', targetSrc],
  '📅': ['calendar', calendarSrc],
  '📄': ['paper', fileTextSrc],
  '✅': ['check', checkCircleSrc],
  '📬': ['mailbox', mailboxSrc],
  '🎓': ['graduation-cap', graduationCapSrc],
  '🏆': ['trophy', trophySrc],
  '🏅': ['medal', medalSrc],
}

export function withHeadingPictograms(html: string): string {
  return html.replace(/(<h[23]>)\s*(.)\uFE0F?\s*/gu, (match, tag, marker) => {
    const icon = markers[marker]
    if (!icon) return match
    const [name, src] = icon
    return `${tag}<img data-pictogram="${name}" src="${src}" alt="" width="25" height="25" draggable="false" style="display:inline-block;vertical-align:-0.29em;margin:0 8px 0 0;border-radius:0;box-shadow:none">`
  })
}
