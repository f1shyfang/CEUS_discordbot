import { dirname } from 'node:path';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DEFAULT_MAPPING_KEY, REQUEST_TYPES } from './lib/requestTypes.js';

function emptyGuild() {
  return { roleMappings: {}, counters: {}, requests: {}, requestChannelId: null };
}

export class Store {
  #filePath;
  #data;

  constructor(filePath) {
    this.#filePath = filePath;
    this.#data = this.#load();
  }

  #load() {
    if (!existsSync(this.#filePath)) return { guilds: {} };
    try {
      return { guilds: {}, ...JSON.parse(readFileSync(this.#filePath, 'utf8')) };
    } catch (error) {
      throw new Error(`Could not parse datastore at ${this.#filePath}: ${error.message}`);
    }
  }

  #save() {
    mkdirSync(dirname(this.#filePath), { recursive: true });
    const tmp = `${this.#filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.#data, null, 2));
    renameSync(tmp, this.#filePath);
  }

  #guild(guildId) {
    this.#data.guilds[guildId] ??= emptyGuild();
    return this.#data.guilds[guildId];
  }

  addRole(guildId, type, roleId) {
    const guild = this.#guild(guildId);
    const roles = (guild.roleMappings[type] ??= []);
    if (roles.includes(roleId)) return false;
    roles.push(roleId);
    this.#save();
    return true;
  }

  removeRole(guildId, type, roleId) {
    const guild = this.#guild(guildId);
    const roles = guild.roleMappings[type] ?? [];
    const index = roles.indexOf(roleId);
    if (index === -1) return false;
    roles.splice(index, 1);
    if (roles.length === 0) delete guild.roleMappings[type];
    this.#save();
    return true;
  }

  rolesFor(guildId, type) {
    const mappings = this.#guild(guildId).roleMappings;
    return [...new Set([...(mappings[type] ?? []), ...(mappings[DEFAULT_MAPPING_KEY] ?? [])])];
  }

  mappings(guildId) {
    return structuredClone(this.#guild(guildId).roleMappings);
  }

  nextRequestId(guildId, type) {
    const guild = this.#guild(guildId);
    const next = (guild.counters[type] ?? 0) + 1;
    guild.counters[type] = next;
    this.#save();
    return `${REQUEST_TYPES[type].code}-${next}`;
  }

  createRequest(guildId, request) {
    this.#guild(guildId).requests[request.id] = request;
    this.#save();
    return request;
  }

  getRequest(guildId, id) {
    return this.#guild(guildId).requests[id?.toUpperCase()] ?? null;
  }

  findByThread(guildId, threadId) {
    return Object.values(this.#guild(guildId).requests).find((request) => request.threadId === threadId) ?? null;
  }

  updateRequest(guildId, id, patch) {
    const request = this.getRequest(guildId, id);
    if (!request) return null;
    Object.assign(request, patch);
    this.#save();
    return request;
  }

  openRequests(guildId) {
    return Object.values(this.#guild(guildId).requests)
      .filter((request) => request.status === 'open')
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  setRequestChannel(guildId, channelId) {
    this.#guild(guildId).requestChannelId = channelId ?? null;
    this.#save();
  }

  getRequestChannel(guildId) {
    return this.#guild(guildId).requestChannelId ?? null;
  }
}
