import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listUserJobs, getConversionJob, deleteJobFiles } from "@/lib/conversion-jobs";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ jobs: [] });
    }
    const jobs = await listUserJobs(session.user.id, 10);
    return NextResponse.json({ jobs });
  } catch {
    return NextResponse.json({ jobs: [] });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId");
    if (!jobId) return NextResponse.json({ error: "jobId required" }, { status: 400 });

    const job = await getConversionJob(jobId, { userId: session.user.id });
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

    await prisma.conversionJob.update({
      where: { id: jobId },
      data: { status: "error", error: "Cancelled by user" },
    });
    deleteJobFiles(jobId, job.outputDir);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to cancel" }, { status: 500 });
  }
}
