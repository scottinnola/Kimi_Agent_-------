import { PageHeader } from "@/components/page-header";
import { CustomerForm } from "./customer-form";

export const metadata = { title: "New customer" };

export default function NewCustomerPage() {
  return (
    <>
      <PageHeader title="New customer" description="Contact details and the primary service address." />
      <CustomerForm />
    </>
  );
}
