import { toast } from "sonner";

export const notifyError = (error: unknown) => toast.error(error instanceof Error ? error.message : "Something went wrong.");
export const notifySuccess = (message: string) => toast.success(message);
