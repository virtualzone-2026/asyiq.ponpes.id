// app/api/fundraiser/stats/route.ts

import { NextResponse } from 'next/server';
import { createClient } from '@sanity/client';
import { COMMISSION_DONATION_FIELDS, COMMISSION_DONATION_MATCH, FUNDRAISER_PHONE_MATCH, resolveCommissionProfile, summarizeFundraiserCommission, summarizeCommissionBalance, type CommissionDonation } from '@/lib/fundraiser-commission';

// ============================================================================
// NEXT CONFIG
// ============================================================================

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// ============================================================================
// SANITY CONFIG
// ============================================================================

const SANITY_PROJECT_ID =
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ||
  'lsnco71s';

const SANITY_DATASET =
  process.env.NEXT_PUBLIC_SANITY_DATASET ||
  'production';

/**
 * Untuk membaca draft, kita membutuhkan token server.
 *
 * Prioritas:
 *
 * 1. SANITY_API_READ_TOKEN
 * 2. SANITY_API_WRITE_TOKEN
 *
 * Jangan pernah memakai NEXT_PUBLIC_ untuk token.
 */
const SANITY_TOKEN =
  process.env.SANITY_API_READ_TOKEN ||
  process.env.SANITY_API_WRITE_TOKEN;

// ============================================================================
// SANITY SERVER CLIENT
// ============================================================================

const serverClient = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,

  apiVersion: '2026-09-24',

  useCdn: false,

  ...(SANITY_TOKEN
    ? {
        token: SANITY_TOKEN,
      }
    : {}),
});

// ============================================================================
// CONFIG FUNDRAISER
// ============================================================================

const MINIMUM_WITHDRAWAL = Number(
  process.env.FUNDRAISER_MIN_WITHDRAWAL ||
    50000
);

const WITHDRAWAL_ENABLED =
  process.env.FUNDRAISER_WITHDRAWAL_ENABLED !== 'false' &&
  !(process.env.VERCEL_ENV === 'preview' && SANITY_DATASET === 'production');

// ============================================================================
// TYPES
// ============================================================================

type FundraiserProfile = {
  _id: string;

  _updatedAt?: string;

  name?: string;
  phone?: string;
  status?: string;

  feePaid?: number;

  commissionRate?: number;

  programTitle?: string;
  programSlug?: string;

  bankName?: string;
  accountName?: string;
  accountNumber?: string;
};

type DonationItem = CommissionDonation & {
  _id?: string;

  donorName?: string;

  amount?: number;

  slug?: string;

  programTitle?: string;

  createdAt?: string;
  paidAt?: string;
};

type WithdrawalStatus =
  | 'pending'
  | 'approved'
  | 'paid'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | string;

type WithdrawalItem = {
  _id?: string;

  amount?: number;

  status?: WithdrawalStatus;

  requestedAt?: string;
  processedAt?: string;
  paidAt?: string;

  bankName?: string;
  accountName?: string;
  accountNumber?: string;

  referenceNumber?: string;

  note?: string;
  adminNote?: string;
};

type ProgramItem = {
  title?: string;
  slug?: string;
};

type StatsQueryResult = {
  profileCandidates?: FundraiserProfile[];

  donations?: DonationItem[];

  withdrawals?: WithdrawalItem[];

  programs?: ProgramItem[];
};

// ============================================================================
// PHONE NORMALIZER
// ============================================================================

function normalizePhone(input: string) {
  const raw = input.trim();

  const digits =
    raw.replace(/[^0-9]/g, '');

  let international = digits;

  if (digits.startsWith('0')) {
    international =
      `62${digits.slice(1)}`;
  } else if (
    digits.startsWith('8')
  ) {
    international =
      `62${digits}`;
  }

  let local = digits;

  if (
    international.startsWith('62')
  ) {
    local =
      `0${international.slice(2)}`;
  }

  const plus =
    international
      ? `+${international}`
      : '';

  return {
    raw,
    digits,
    international,
    local,
    plus,
  };
}

// ============================================================================
// STATUS NORMALIZER
// ============================================================================

function normalizeFundraiserStatus(
  value?: string
): string {
  const status =
    String(value || '')
      .trim()
      .toLowerCase();

  // APPROVED
  if (
    status === 'approved' ||
    status === 'active' ||
    status === 'aktif' ||
    status === 'disetujui' ||
    status === 'verified' ||
    status === 'terverifikasi'
  ) {
    return 'approved';
  }

  // REJECTED
  if (
    status === 'rejected' ||
    status === 'ditolak'
  ) {
    return 'rejected';
  }

  // CANCELLED
  if (
    status === 'cancelled' ||
    status === 'canceled' ||
    status === 'dibatalkan'
  ) {
    return 'cancelled';
  }

  // PENDING
  if (
    status === 'pending' ||
    status === 'waiting' ||
    status === 'menunggu' ||
    status === 'menunggu verifikasi'
  ) {
    return 'pending';
  }

  return status || 'pending';
}

// ============================================================================
// MASK ACCOUNT NUMBER
// ============================================================================

function maskAccountNumber(
  accountNumber?: string
): string | undefined {
  if (!accountNumber) {
    return undefined;
  }

  const clean =
    String(
      accountNumber
    ).replace(
      /\s+/g,
      ''
    );

  if (
    clean.length <= 4
  ) {
    return clean;
  }

  return `${'*'.repeat(
    clean.length - 4
  )}${clean.slice(-4)}`;
}

// ============================================================================
// NO CACHE RESPONSE
// ============================================================================

function jsonNoStore(
  body: unknown,
  status = 200
) {
  return NextResponse.json(
    body,
    {
      status,

      headers: {
        'Cache-Control':
          'no-store, no-cache, max-age=0, must-revalidate',

        Pragma:
          'no-cache',

        Expires:
          '0',
      },
    }
  );
}

// ============================================================================
// GET
// ============================================================================

export async function GET(
  request: Request
) {
  try {
    // ========================================================================
    // 1. PHONE PARAMETER
    // ========================================================================

    const {
      searchParams,
    } =
      new URL(
        request.url
      );

    const phone =
      searchParams.get(
        'phone'
      );

    if (!phone) {
      return jsonNoStore(
        {
          success: false,

          message:
            'Nomor WhatsApp wajib disertakan.',
        },
        400
      );
    }

    // ========================================================================
    // 2. NORMALIZE PHONE
    // ========================================================================

    const normalized =
      normalizePhone(
        phone
      );

    if (
      !normalized.digits ||
      normalized.digits.length <
        8
    ) {
      return jsonNoStore(
        {
          success: false,

          message:
            'Format nomor WhatsApp tidak valid.',
        },
        400
      );
    }

    // ========================================================================
    // 3. GROQ
    // ========================================================================
    //
    // PENTING:
    //
    // profileCandidates TIDAK membuang draft.
    //
    // Donations / withdrawal / program tetap hanya memakai published data.
    //
    // ========================================================================

    const query = `
      {
        "profileCandidates": *[
          _type == "fundraiser" &&
          !(_id in path("drafts.**")) &&
          ${FUNDRAISER_PHONE_MATCH}
        ]
        | order(_updatedAt desc) {
          _id,
          _updatedAt,

          name,
          phone,
          status,

          feePaid,
          commissionRate,

          bankName,
          accountName,
          accountNumber,

          "programTitle": program->title,
          "programSlug": program->slug.current
        },

        "donations": *[
          _type == "donationTransaction" &&

          !(_id in path("drafts.**")) &&

          status == "success" &&

          ${COMMISSION_DONATION_MATCH}
        ]
        | order(
            coalesce(
              paidAt,
              _createdAt
            ) desc
          ) {
          _id,

          ${COMMISSION_DONATION_FIELDS},

          donorName,

          slug,

          "programTitle": coalesce(
            programTitle,

            *[
              _type == "program" &&
              slug.current == ^.slug &&
              !(_id in path("drafts.**"))
            ][0].title,

            "Sedekah Umum / Non-Slug"
          ),

          "createdAt": _createdAt,

          paidAt
        },

        "withdrawals": *[
          _type == "fundraiserWithdrawal" &&

          !(_id in path("drafts.**")) &&

          (
            fundraiserPhone == $phoneInternational ||
            fundraiserPhone == $phoneLocal ||
            fundraiserPhone == $phonePlus ||
            fundraiserPhone == $phoneRaw ||
            fundraiserPhone == $phoneDigits ||

            fundraiser->phone == $phoneInternational ||
            fundraiser->phone == $phoneLocal ||
            fundraiser->phone == $phonePlus ||
            fundraiser->phone == $phoneRaw ||
            fundraiser->phone == $phoneDigits
          )
        ]
        | order(
            coalesce(
              requestedAt,
              _createdAt
            ) desc
          ) {
          _id,

          amount,

          status,

          "requestedAt": coalesce(
            requestedAt,
            _createdAt
          ),

          processedAt,

          paidAt,

          bankName,

          accountName,

          accountNumber,

          referenceNumber,

          note,

          adminNote
        },

        "programs": *[
          _type == "program" &&

          !(_id in path("drafts.**")) &&

          defined(
            slug.current
          )
        ]
        | order(
            title asc
          ) {
          title,

          "slug":
            slug.current
        }
      }
    `;

    // ========================================================================
    // 4. FETCH SANITY
    // ========================================================================

    /**
     * Jika token tersedia gunakan RAW perspective.
     *
     * RAW memungkinkan server melihat:
     *
     * - dokumen published
     * - drafts.xxx
     *
     * Tanpa token, fallback hanya published.
     */

    const perspective:
      | 'raw'
      | 'published' =
      SANITY_TOKEN
        ? 'raw'
        : 'published';

    const data =
      await serverClient.fetch<StatsQueryResult>(
        query,

        {
          phoneInternational:
            normalized.international,

          phoneLocal:
            normalized.local,

          phonePlus:
            normalized.plus,

          phoneRaw:
            normalized.raw,

          phoneDigits:
            normalized.digits,
        },

        {
          cache:
            'no-store',

          perspective,
        }
      );

    // ========================================================================
    // 5. RESOLVE PROFILE
    // ========================================================================

    const profile =
      resolveCommissionProfile(
        data?.profileCandidates
      );

    if (!profile) {
      return jsonNoStore(
        {
          success: false,

          message:
            data?.profileCandidates?.length ? 'Data fundraiser ganda; hubungi pengurus.' : 'Data fundraiser tidak ditemukan.',
        },
        data?.profileCandidates?.length ? 409 : 404
      );
    }

    // ========================================================================
    // 6. NORMALIZE STATUS
    // ========================================================================

    const fundraiserStatus =
      profile.status === 'approved' ? 'approved' :
        normalizeFundraiserStatus(profile.status) === 'approved' ? 'pending' : normalizeFundraiserStatus(profile.status);

    // ========================================================================
    // 7. NORMALIZE ARRAY
    // ========================================================================

    const { donations, totalEarnings, commissionRate, totalCommission } = summarizeFundraiserCommission(
      Array.isArray(data?.donations) ? data.donations : [], profile._id, profile.commissionRate
    );

    const withdrawals =
      Array.isArray(
        data?.withdrawals
      )
        ? data.withdrawals
        : [];

    const programs =
      Array.isArray(
        data?.programs
      )
        ? data.programs.filter(
            (program) =>
              Boolean(
                program?.slug &&
                  program?.title
              )
          )
        : [];

    const commissionPercent = Math.round(commissionRate * 100);

    // ========================================================================
    // 11. WITHDRAWAL TOTAL
    // ========================================================================

    const { totalWithdrawn, pendingWithdrawal, availableCommission } = summarizeCommissionBalance(
      totalCommission, withdrawals, profile.feePaid
    );

    // ========================================================================
    // 14. SAFE PROFILE
    // ========================================================================

    const safeProfile = {
      /**
       * Hilangkan prefix drafts.
       *
       * Frontend tidak perlu mengetahui
       * apakah dokumen berasal dari drafts.xxx.
       */
      _id:
        profile._id.replace(
          /^drafts\./,
          ''
        ),

      name:
        profile.name ||
        'Fundraiser',

      /**
       * Gunakan nomor international
       * agar tracking referral konsisten.
       */
      phone:
        normalizePhone(
          profile.phone ||
            phone
        ).international,

      /**
       * INI YANG DIPAKAI DASHBOARD.
       */
      status:
        fundraiserStatus,

      feePaid:
        Number(
          profile.feePaid ||
            0
        ),

      commissionRate,

      programTitle:
        profile.programTitle,

      programSlug:
        profile.programSlug,

      bankName:
        profile.bankName,

      accountName:
        profile.accountName,

      accountNumber:
        maskAccountNumber(
          profile.accountNumber
        ),
    };

    // ========================================================================
    // 15. SAFE WITHDRAWALS
    // ========================================================================

    const safeWithdrawals =
      withdrawals.map(
        (item) => ({
          ...item,

          amount:
            Number(
              item.amount ||
                0
            ),

          status:
            String(
              item.status ||
                'pending'
            )
              .trim()
              .toLowerCase(),

          accountNumber:
            maskAccountNumber(
              item.accountNumber
            ),
        })
      );

    // ========================================================================
    // 16. RESPONSE
    // ========================================================================

    return jsonNoStore({
      success: true,

      // ----------------------------------------------------------------------
      // PROFILE
      // ----------------------------------------------------------------------

      profile:
        safeProfile,

      // ----------------------------------------------------------------------
      // STATUS
      // ----------------------------------------------------------------------

      status:
        fundraiserStatus,

      isApproved:
        fundraiserStatus ===
        'approved',

      // ----------------------------------------------------------------------
      // DONATION
      // ----------------------------------------------------------------------

      totalEarnings,

      donationCount:
        donations.length,

      history:
        donations.map(({_id,donorName,amount,slug,programTitle,createdAt,paidAt})=>({_id,donorName,amount,slug,programTitle,createdAt,paidAt})),

      // ----------------------------------------------------------------------
      // COMMISSION
      // ----------------------------------------------------------------------

      commissionRate,

      commissionPercent,

      totalCommission,

      // ----------------------------------------------------------------------
      // WITHDRAWAL
      // ----------------------------------------------------------------------

      totalWithdrawn,

      pendingWithdrawal,

      availableCommission,

      withdrawals:
        safeWithdrawals,

      withdrawalCount:
        safeWithdrawals.length,

      // ----------------------------------------------------------------------
      // WITHDRAW CONFIG
      // ----------------------------------------------------------------------

      withdrawalConfig: {
        enabled:
          WITHDRAWAL_ENABLED && fundraiserStatus === 'approved',

        minimum:
          MINIMUM_WITHDRAWAL,

        maximum:
          availableCommission,
      },

      // ----------------------------------------------------------------------
      // PROGRAM
      // ----------------------------------------------------------------------

      programs,
    });
  } catch (
    error: unknown
  ) {
    console.error(
      '🔥 API Fundraiser Stats Error:',
      error
    );

    return jsonNoStore(
      {
        success: false,

        message:
          'Terjadi kesalahan saat mengambil data fundraiser.',
      },
      500
    );
  }
}