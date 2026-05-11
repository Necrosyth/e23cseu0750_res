import { Schema, model, Document } from 'mongoose';

// Interface for Resume subdocument
export interface IResume extends Document {
  title: string;
  data: any; // The Gemini JSON analysis
  originalFileContent?: string; // Store the original file content for bulk comparisons
  originalFileName?: string; // Store the original file name
  createdAt: Date;
  updatedAt: Date;
}

// Interface for User document
export interface IUser extends Document {
  email: string;
  passwordHash: string;
  resumes: IResume[];
}

// Resume schema (subdocument)
const ResumeSchema = new Schema({
  title: { type: String, required: true },
  data: { type: Schema.Types.Mixed, required: true }, // The Gemini JSON analysis
  originalFileContent: { type: String }, // Store the original file content for bulk comparisons
  originalFileName: { type: String }, // Store the original file name
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// User schema
const UserSchema = new Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  resumes: [ResumeSchema]
});

export default model<IUser>('User', UserSchema);