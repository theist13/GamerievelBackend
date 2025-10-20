import {
  createUser,
  findByUsername,
  touchLogin,
  getItemIdByCode,
  addInventoryQuantity,
  listUserInventory,
  type UserInventoryRow,
  getCurrentGaranteeLeft,
} from "../repositories/userRepository.js";
import { type User } from "../types/User.js";
import { BadRequest } from "../utils/httpErrors.js";

import { issueTokenForUser } from "../sockets/tokenStore.js";

const STARTER_TICKET_CODE = "TICKET_STD";
const STARTER_TICKET_QTY = 100;


type AuthUserLite = { id: number; username: string };

export interface AuthResult {
  user: AuthUserLite;          
  items: UserInventoryRow[];
  garanteeLeft:Number,
  socketToken: String     
}

export async function loginOrRegister(username: string): Promise<AuthResult> {
  const name = username?.trim();
  if (!name) throw BadRequest("username required");

  let user: User | null = await findByUsername(name);

  if (!user) {
    user = await createUser(name);

    const ticketItemId = await getItemIdByCode(STARTER_TICKET_CODE);
    if (ticketItemId == null) {
      throw BadRequest(`starter ticket not found: code=${STARTER_TICKET_CODE}. Seed items first.`);
    }
    await addInventoryQuantity(user.id, ticketItemId, STARTER_TICKET_QTY);
  } else {
    await touchLogin(user.id);
  }

  const items = await listUserInventory(user.id);

  
  const socketToken = issueTokenForUser(user.id);
  
  const garanteeLeft = await getCurrentGaranteeLeft(user.id);

  const userLite: AuthUserLite = { id: user.id, username: user.username ,  };

  return { user : userLite, items, garanteeLeft , socketToken };
}
