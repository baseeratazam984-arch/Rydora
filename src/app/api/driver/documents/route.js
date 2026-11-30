import { handle, ok, parse, readJson } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { documentsSchema } from "@/lib/validation";
import { serializeDriver } from "@/lib/serializers";
import { notifyAdmins } from "@/lib/notifications";
import Driver from "@/lib/models/Driver";

export async function POST(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const data = parse(documentsSchema, await readJson(request));

    const driver = await Driver.findById(account._id);
    const existing = driver.documents || [];
    const byType = new Map(existing.map((doc) => [doc.type, doc]));

    for (const doc of data.documents) {
      byType.set(doc.type, {
        type: doc.type,
        label: doc.label || "",
        url: doc.url,
        publicId: doc.publicId || "",
        status: "pending",
        uploadedAt: new Date(),
      });
    }

    driver.documents = Array.from(byType.values());
    driver.verificationStatus = "pending";
    driver.verificationNote = "";
    driver.reviewedAt = null;
    driver.reviewedBy = null;
    driver.submittedAt = new Date();
    driver.isOnline = false;
    await driver.save();
    await driver.populate("vehicle");

    await notifyAdmins({
      type: "driver_documents",
      title: "Driver documents submitted",
      body: `${driver.name} submitted verification documents for review.`,
      link: `/admin/drivers/${driver._id}`,
      icon: "shield",
      meta: { driverId: String(driver._id) },
    });

    return ok({ account: serializeDriver(driver, { self: true }) });
  });
}
