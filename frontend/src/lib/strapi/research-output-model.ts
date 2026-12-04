import type { Publication } from "./department";
import type { RelatedUnit } from "./notices-model";

/** A publication on the Research page, with its department and whether an editor features it. Types only. */
export interface ListedPublication extends Publication {
  featured: boolean;
  department: (RelatedUnit & { slug: string }) | null;
}
