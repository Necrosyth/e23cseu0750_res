import React, { useState } from 'react';
import { X, Plus, ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface SkillsManagerProps {
  matchedSkills: string[];
  missingSkills: string[];
  onSkillsUpdate: (matchedSkills: string[], missingSkills: string[]) => void;
}

const SkillsManager: React.FC<SkillsManagerProps> = ({
  matchedSkills,
  missingSkills,
  onSkillsUpdate
}) => {
  // State for new skills being added
  const [newMatchedSkill, setNewMatchedSkill] = useState('');
  const [newMissingSkill, setNewMissingSkill] = useState('');
  
  // Create local copies of skills that we can modify
  const [localMatchedSkills, setLocalMatchedSkills] = useState<string[]>(matchedSkills);
  const [localMissingSkills, setLocalMissingSkills] = useState<string[]>(missingSkills);
  
  // Add a matched skill
  const addMatchedSkill = () => {
    if (newMatchedSkill.trim() === '') return;
    
    // Check if skill is already in matched skills
    if (localMatchedSkills.some(skill => skill.toLowerCase() === newMatchedSkill.toLowerCase())) {
      return;
    }
    
    // If the skill is in missing skills, remove it from there
    const updatedMissingSkills = localMissingSkills.filter(
      skill => skill.toLowerCase() !== newMatchedSkill.toLowerCase()
    );
    
    setLocalMatchedSkills([...localMatchedSkills, newMatchedSkill]);
    setLocalMissingSkills(updatedMissingSkills);
    setNewMatchedSkill('');
    
    // Update parent component
    onSkillsUpdate([...localMatchedSkills, newMatchedSkill], updatedMissingSkills);
  };
  
  // Add a missing skill
  const addMissingSkill = () => {
    if (newMissingSkill.trim() === '') return;
    
    // Check if skill is already in missing skills
    if (localMissingSkills.some(skill => skill.toLowerCase() === newMissingSkill.toLowerCase())) {
      return;
    }
    
    // If the skill is in matched skills, remove it from there
    const updatedMatchedSkills = localMatchedSkills.filter(
      skill => skill.toLowerCase() !== newMissingSkill.toLowerCase()
    );
    
    setLocalMissingSkills([...localMissingSkills, newMissingSkill]);
    setLocalMatchedSkills(updatedMatchedSkills);
    setNewMissingSkill('');
    
    // Update parent component
    onSkillsUpdate(updatedMatchedSkills, [...localMissingSkills, newMissingSkill]);
  };
  
  // Remove a matched skill
  const removeMatchedSkill = (skillToRemove: string) => {
    const updatedSkills = localMatchedSkills.filter(skill => skill !== skillToRemove);
    setLocalMatchedSkills(updatedSkills);
    
    // Update parent component
    onSkillsUpdate(updatedSkills, localMissingSkills);
  };
  
  // Remove a missing skill
  const removeMissingSkill = (skillToRemove: string) => {
    const updatedSkills = localMissingSkills.filter(skill => skill !== skillToRemove);
    setLocalMissingSkills(updatedSkills);
    
    // Update parent component
    onSkillsUpdate(localMatchedSkills, updatedSkills);
  };
  
  // Move a skill from matched to missing
  const moveToMissing = (skill: string) => {
    const updatedMatchedSkills = localMatchedSkills.filter(s => s !== skill);
    
    // Only add if not already in missing skills
    if (!localMissingSkills.some(s => s.toLowerCase() === skill.toLowerCase())) {
      setLocalMissingSkills([...localMissingSkills, skill]);
      setLocalMatchedSkills(updatedMatchedSkills);
      
      // Update parent component
      onSkillsUpdate(updatedMatchedSkills, [...localMissingSkills, skill]);
    }
  };
  
  // Move a skill from missing to matched
  const moveToMatched = (skill: string) => {
    const updatedMissingSkills = localMissingSkills.filter(s => s !== skill);
    
    // Only add if not already in matched skills
    if (!localMatchedSkills.some(s => s.toLowerCase() === skill.toLowerCase())) {
      setLocalMatchedSkills([...localMatchedSkills, skill]);
      setLocalMissingSkills(updatedMissingSkills);
      
      // Update parent component
      onSkillsUpdate([...localMatchedSkills, skill], updatedMissingSkills);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="mb-4">
          <Plus className="h-4 w-4 mr-2" />
          Manage Skills
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Manage Skills</DialogTitle>
          <DialogDescription>
            Add, remove, or reclassify skills to refine the analysis results.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
          {/* Matched Skills */}
          <div>
            <h3 className="text-lg font-medium mb-2">Matched Skills</h3>
            <div className="flex mb-2">
              <Input
                placeholder="Add new matched skill"
                value={newMatchedSkill}
                onChange={(e) => setNewMatchedSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addMatchedSkill()}
                className="mr-2"
              />
              <Button onClick={addMatchedSkill} size="sm">Add</Button>
            </div>
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {localMatchedSkills.map((skill) => (
                <div key={skill} className="flex items-center justify-between bg-secondary/20 rounded p-2">
                  <span className="mr-2">{skill}</span>
                  <div className="flex space-x-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => moveToMissing(skill)}
                      title="Move to missing skills"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => removeMatchedSkill(skill)}
                      title="Remove skill"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {localMatchedSkills.length === 0 && (
                <p className="text-muted-foreground text-sm">No matched skills yet</p>
              )}
            </div>
          </div>
          
          {/* Missing Skills */}
          <div>
            <h3 className="text-lg font-medium mb-2">Missing Skills</h3>
            <div className="flex mb-2">
              <Input
                placeholder="Add new missing skill"
                value={newMissingSkill}
                onChange={(e) => setNewMissingSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addMissingSkill()}
                className="mr-2"
              />
              <Button onClick={addMissingSkill} size="sm">Add</Button>
            </div>
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {localMissingSkills.map((skill) => (
                <div key={skill} className="flex items-center justify-between bg-destructive/10 rounded p-2">
                  <span className="mr-2">{skill}</span>
                  <div className="flex space-x-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => moveToMatched(skill)}
                      title="Move to matched skills"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => removeMissingSkill(skill)}
                      title="Remove skill"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {localMissingSkills.length === 0 && (
                <p className="text-muted-foreground text-sm">No missing skills</p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SkillsManager; 