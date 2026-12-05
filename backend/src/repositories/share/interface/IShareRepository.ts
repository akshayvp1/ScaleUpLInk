import ShareRepository from "../shareRepository";

export type ShareDetails = Awaited<ReturnType<ShareRepository["getShareDetails"]>>;

export interface IShareRepository {
  addShare(postId: string, userId: string): Promise<{ totalShare: number }>;
  getShareDetails(postId: string, sharedBy?: string): Promise<ShareDetails>;
}