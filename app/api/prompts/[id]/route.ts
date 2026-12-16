import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"

type RouteContext = {
    params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
    try {
        const params = await context.params
        const { id } = params
        const prompts = await prisma.prompt.findUnique({
            where: { id: id },
            include: {
                category: true,
                tags: {
                    include: { tag: true }
                }
            }
        })// cmwtgbajm0000s8q63yck2c93

        // pobierz z prisma prompt ktory ma id o wartosci id
        if (!prompts) {
            return NextResponse.json({ status: "Not found" }, { status: 404 })
        }
        return NextResponse.json({ data: prompts }, { status: 200 })
    } catch {
        return NextResponse.json({ success: false }, { status: 500 });
    }
}

export async function PUT(request: Request, context: RouteContext) {
    try {
        const { id } = await context.params
        const body = await request.json()

        const data: Prisma.PromptUpdateInput = {}

        if (body.title !== undefined) data.title = body.title
        if (body.description !== undefined) data.description = body.description
        if (body.systemPrompt !== undefined) data.systemPrompt = body.systemPrompt
        if (body.userPrompt !== undefined) data.userPrompt = body.userPrompt
        if (body.targetModel !== undefined) data.targetModel = body.targetModel

        if (body.categoryId !== undefined) {
            data.category = { connect: { id: body.categoryId } }
        }

        if (body.tagIds !== undefined) {
            data.tags = {
                deleteMany: {},
                create: body.tagIds.map((tagId: string) => ({
                    tag: { connect: { id: tagId } },
                })),
            }
        }

        const prompt = await prisma.prompt.update({
            where: { id },
            data,
        })
        return NextResponse.json({ success: true, data: prompt }, { status: 200 })
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
            return NextResponse.json({ success: false, error: "Prompt not found" }, { status: 404 })
        }
        return NextResponse.json({ success: false, error: "Unable to update prompt" }, { status: 500 })
    }
}

export async function DELETE(_request: Request, context: RouteContext) {
    try {
        const { id } = await context.params
        await prisma.prompt.delete({
            where: { id }
        })
        return NextResponse.json({ success: true }, { status: 200 })
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
            return NextResponse.json({ success: false, error: "Prompt not found" }, { status: 404 })
        }
        return NextResponse.json({ success: false, error: "Unable to delete prompt" }, { status: 500 })
    }
}