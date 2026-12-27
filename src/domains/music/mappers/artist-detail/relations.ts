/**
 * The rows an artist is linked to: the staff profile and other artists.
 *
 * @module domains/music/mappers/artist-detail/relations
 */
import { toArtistImageUrl } from '@media/mappers/artist-gallery'
import type { ArtistDetailRow, ArtistMembershipRow } from '@music/types'
import { toStaffPortraitId } from '@music/utils/same-person'

/** The staff row behind the artist, only when the names agree. */
export const matchStaff = ({ name, malId, ...row }: ArtistDetailRow) => {
  if (malId === null || row.staffName === null) return null
  const names = {
    name: row.staffName,
    givenName: row.staffGivenName,
    familyName: row.staffFamilyName,
    aliases: row.staffAliases ?? [],
  }
  if (toStaffPortraitId(name, malId, names) === null) return null
  return {
    malId,
    name: row.staffName,
    birthday: row.staffBirthday,
    about: row.about,
    nameNative: row.staffNameNative,
    deathDate: row.staffDeathDate,
    activeFrom: row.staffActiveFrom,
    activeTo: row.staffActiveTo,
  }
}

/** One side of the memberships, as linkable artists. */
export const toRelatives = (rows: ArtistMembershipRow[], isMember: boolean) =>
  rows
    .filter((row) => row.isMember === isMember)
    .map(({ id, name, media }) => ({
      id,
      name,
      imageUrl: toArtistImageUrl(id, media),
    }))
