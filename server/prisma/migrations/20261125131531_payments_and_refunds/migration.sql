-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "razorpayRefundId" TEXT,
ADD COLUMN     "refundAmount" INTEGER;
