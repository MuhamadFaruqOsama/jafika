import { randomUUID } from "crypto"
import { extname } from "path"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/server"
import { uploadQuestionMaterial, uploadQuestionThumbnail } from "@/lib/supabase/storage"

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

function toBoolean(value: FormDataEntryValue | null, fallback: boolean) {
  if (typeof value !== "string") return fallback
  return value === "true"
}

function isPdfFile(file: File) {
  return file.type === "application/pdf" || extname(file.name).toLowerCase() === ".pdf"
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const title = String(formData.get("title") ?? "").trim()
    const description = String(formData.get("description") ?? "").trim()
    const kpkMode = toBoolean(formData.get("kpkMode"), true)
    const fpbMode = toBoolean(formData.get("fpbMode"), true)
    const publicAccess = toBoolean(formData.get("publicAccess"), true)
    const assistant3d = toBoolean(formData.get("assistant3d"), true)
    const materialFile = formData.get("material")
    const thumbnailFile = formData.get("thumbnail")

    let parsedFindNumber: unknown = []
    try {
      parsedFindNumber = JSON.parse(String(formData.get("findNumber") ?? "[]"))
    } catch {
      parsedFindNumber = []
    }

    const findNumber = Array.isArray(parsedFindNumber) ? parsedFindNumber : []

    if (!title) {
      return jsonError("Judul soal wajib diisi.")
    }

    if (!description) {
      return jsonError("Deskripsi soal wajib diisi.")
    }

    const isPemfaktoran = !kpkMode && !fpbMode

    if (isPemfaktoran) {
      if (findNumber.length < 1) {
        return jsonError("Minimal isi satu bilangan untuk difaktorkan.")
      }
    } else {
      if (findNumber.length < 2) {
        return jsonError("Minimal isi dua bilangan untuk dicari.")
      }
    }

    const normalizedFindNumber = findNumber
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value > 1)

    if (isPemfaktoran && normalizedFindNumber.length < 1) {
      return jsonError("Bilangan yang akan difaktorkan harus lebih dari 1.")
    }

    if (!isPemfaktoran && normalizedFindNumber.length < 2) {
      return jsonError("Bilangan yang dicari tidak valid (minimal 2 bilangan lebih dari 1).")
    }

    let material: string | null = null
    if (materialFile instanceof File && materialFile.size > 0) {
      if (!isPdfFile(materialFile)) {
        return jsonError("Materi harus berformat PDF.")
      }

      material = await uploadQuestionMaterial(materialFile)
    }

    let thumbnail: string | null = null
    if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
      if (!thumbnailFile.type.startsWith("image/")) {
        return jsonError("Thumbnail harus berupa gambar.")
      }

      thumbnail = await uploadQuestionThumbnail(thumbnailFile)
    }

    const supabase = await createClient()
    const { data: authData, error: authError } = await supabase.auth.getUser()

    if (authError || !authData.user) {
      return jsonError("Sesi login tidak valid. Silakan login ulang.", 401)
    }

    const ownerId = authData.user.id
    const creatorName = String(
      authData.user.user_metadata?.nickname ??
      authData.user.user_metadata?.username ??
      authData.user.email ??
      "Pengguna",
    ).trim()

    const insertPayload: Record<string, unknown> = {
      uuid: randomUUID(),
      user_id: ownerId,
      creator_name: creatorName || "Pengguna",
      title,
      kpk_mode: kpkMode,
      fpb_mode: fpbMode,
      description,
      material,
      find_number: normalizedFindNumber,
      thumbnail,
      public_access: publicAccess,
      "3d_assistant": assistant3d,
    }

    const rawCp = formData.get("cp")
    if (rawCp !== null) {
      insertPayload.cp = String(rawCp).trim() || null
    }

    const rawTp = formData.get("tp")
    if (rawTp !== null) {
      try {
        const parsedTp = JSON.parse(String(rawTp))
        insertPayload.tp = Array.isArray(parsedTp)
          ? parsedTp.map(String).map((s) => s.trim()).filter(Boolean)
          : []
      } catch {
        insertPayload.tp = []
      }
    }

    const { data: createdQuestion, error: createQuestionError } = await supabase
      .from("question")
      .insert(insertPayload)
      .select("id, uuid")
      .single()

    if (createQuestionError || !createdQuestion) {
      return jsonError(createQuestionError?.message ?? "Gagal menyimpan soal.", 500)
    }

    revalidatePath("/studio")
    revalidatePath("/studio/soal")

    return NextResponse.json(
      {
        message: "Soal berhasil dibuat.",
        question: createdQuestion,
      },
      { status: 201 },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan pada server."
    return jsonError(message, 500)
  }
}
