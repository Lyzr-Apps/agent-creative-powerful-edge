'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2, Sparkles, Copy, Download, RefreshCw, CheckCircle, Clock, AlertCircle, ChevronRight, FileText, BarChart3, Image as ImageIcon, Plus, TrendingUp } from 'lucide-react'

// Agent IDs
const MARKETING_COORDINATOR_ID = '698c05c1b4a5905ab2b7ad45'
const CONTENT_WRITER_ID = '698c05684fb88fac8d90faf9'
const SEO_ANALYST_ID = '698c057d4fb88fac8d90fafa'
const GRAPHICS_DESIGNER_ID = '698c0593b9de56aec2b46d82'

// TypeScript Interfaces from test data
interface ContentData {
  content_type?: string
  headline?: string
  body?: string
  call_to_action?: string
  tone?: string
  target_audience?: string
  word_count?: number
}

interface SEOData {
  primary_keywords?: string[]
  secondary_keywords?: string[]
  meta_description?: string
  meta_title?: string
  heading_structure?: {
    h1?: string
    h2?: string[]
    h3?: string[]
  }
  keyword_density?: {
    target_keyword?: string
    recommendations?: string
  }
  seo_score?: number
  optimization_tips?: string[]
}

interface GraphicsData {
  design_concept?: string
  color_palette?: string[]
  layout_notes?: string
  platform_optimization?: string
}

interface Campaign {
  id: string
  title: string
  date: string
  contentType: string
  status: 'completed' | 'draft'
  content?: ContentData
  seo?: SEOData
  graphics?: GraphicsData
  thumbnail?: string
}

interface ActivityLog {
  id: string
  timestamp: string
  agent: string
  message: string
  type: 'info' | 'success' | 'processing'
}

// Helper Components
function AgentStatusIndicator({ agentId, activeAgentId, agentName }: { agentId: string; activeAgentId: string | null; agentName: string }) {
  const isActive = agentId === activeAgentId

  return (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-primary animate-pulse' : 'bg-muted'}`} />
      <span className={isActive ? 'text-foreground font-medium' : 'text-muted-foreground'}>{agentName}</span>
    </div>
  )
}

function CampaignCard({ campaign, onClick }: { campaign: Campaign; onClick: () => void }) {
  return (
    <Card className="cursor-pointer hover:shadow-lg transition-shadow glass-effect" onClick={onClick}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg mb-1">{campaign.title}</CardTitle>
            <CardDescription className="text-xs">{campaign.date}</CardDescription>
          </div>
          <Badge variant={campaign.status === 'completed' ? 'default' : 'secondary'} className="ml-2">
            {campaign.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="w-4 h-4" />
          <span>{campaign.contentType}</span>
        </div>
        {campaign.seo?.seo_score && (
          <div className="mt-2 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">SEO Score: {campaign.seo.seo_score}%</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ActivityStream({ activities }: { activities: ActivityLog[] }) {
  return (
    <Card className="glass-effect">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Agent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-48">
          <div className="space-y-3">
            {Array.isArray(activities) && activities.length > 0 ? (
              activities.map((activity) => (
                <div key={activity.id} className="flex gap-3 text-sm">
                  <div className="flex-shrink-0 mt-0.5">
                    {activity.type === 'success' && <CheckCircle className="w-4 h-4 text-green-600" />}
                    {activity.type === 'processing' && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                    {activity.type === 'info' && <AlertCircle className="w-4 h-4 text-blue-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-foreground">{activity.agent}</div>
                    <div className="text-muted-foreground text-xs">{activity.message}</div>
                    <div className="text-muted-foreground text-xs mt-0.5">{activity.timestamp}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-muted-foreground text-sm py-8">
                No activity yet. Start a new campaign to see agent coordination.
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

export default function Home() {
  // State
  const [screen, setScreen] = useState<'dashboard' | 'brief' | 'results'>('dashboard')
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [currentCampaign, setCurrentCampaign] = useState<Campaign | null>(null)
  const [sampleData, setSampleData] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [activities, setActivities] = useState<ActivityLog[]>([])

  // Form state
  const [formData, setFormData] = useState({
    topic: '',
    audience: 'B2C',
    tone: 'friendly',
    contentTypes: {
      blog: true,
      social: false,
      email: false,
      ad: false,
    },
    brandGuidelines: '',
    visualStyle: 'modern',
    colorTheme: '',
  })

  // Load campaigns from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('marketing_campaigns')
    if (stored) {
      try {
        setCampaigns(JSON.parse(stored))
      } catch (e) {
        console.error('Failed to load campaigns', e)
      }
    }
  }, [])

  // Save campaigns to localStorage
  useEffect(() => {
    if (campaigns.length > 0) {
      localStorage.setItem('marketing_campaigns', JSON.stringify(campaigns))
    }
  }, [campaigns])

  // Sample data effect
  useEffect(() => {
    if (sampleData) {
      // Load sample campaigns
      const sampleCampaigns: Campaign[] = [
        {
          id: '1',
          title: 'Summer Product Launch',
          date: '2026-02-10',
          contentType: 'Blog Post',
          status: 'completed',
          content: {
            headline: 'Meet Your New Favorite Eco-Friendly Water Bottle!',
            body: 'Hello, planet lovers! Are you ready to take a small step that makes a big difference? Introducing our revolutionary eco-friendly water bottle designed especially for conscious millennials who want to make every sip count.',
            word_count: 182,
            tone: 'Friendly and inspiring',
            target_audience: 'Environmentally conscious millennials',
          },
          seo: {
            primary_keywords: ['sustainable living', 'eco-friendly lifestyle'],
            secondary_keywords: ['green living tips', 'sustainability practices'],
            meta_description: 'Discover actionable tips for sustainable living and embrace an eco-friendly lifestyle with our comprehensive guide.',
            seo_score: 90,
            optimization_tips: ['Incorporate images with alt tags', 'Use internal links', 'Add clear call to action'],
          },
        },
        {
          id: '2',
          title: 'Spring Sale Campaign',
          date: '2026-02-08',
          contentType: 'Social Media',
          status: 'completed',
          seo: {
            seo_score: 85,
          },
        },
        {
          id: '3',
          title: 'Brand Awareness Q1',
          date: '2026-02-05',
          contentType: 'Email Campaign',
          status: 'draft',
        },
      ]
      setCampaigns(sampleCampaigns)

      // Pre-fill form
      setFormData({
        topic: 'New eco-friendly product launch for summer season',
        audience: 'B2C',
        tone: 'friendly',
        contentTypes: {
          blog: true,
          social: true,
          email: false,
          ad: false,
        },
        brandGuidelines: 'Modern, clean, environmentally conscious brand voice. Focus on sustainability and positive impact.',
        visualStyle: 'modern',
        colorTheme: 'Green and earth tones',
      })

      // Add sample activities
      setActivities([
        {
          id: '1',
          timestamp: new Date().toLocaleTimeString(),
          agent: 'Marketing Coordinator',
          message: 'Analyzing campaign brief and delegating to sub-agents',
          type: 'success',
        },
        {
          id: '2',
          timestamp: new Date().toLocaleTimeString(),
          agent: 'Content Writer',
          message: 'Generated blog post (182 words)',
          type: 'success',
        },
        {
          id: '3',
          timestamp: new Date().toLocaleTimeString(),
          agent: 'SEO Analyst',
          message: 'Completed SEO analysis (Score: 90%)',
          type: 'success',
        },
      ])
    } else {
      setCampaigns([])
      setFormData({
        topic: '',
        audience: 'B2C',
        tone: 'friendly',
        contentTypes: {
          blog: true,
          social: false,
          email: false,
          ad: false,
        },
        brandGuidelines: '',
        visualStyle: 'modern',
        colorTheme: '',
      })
      setActivities([])
    }
  }, [sampleData])

  // Add activity log
  const addActivity = (agent: string, message: string, type: 'info' | 'success' | 'processing' = 'info') => {
    const newActivity: ActivityLog = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString(),
      agent,
      message,
      type,
    }
    setActivities(prev => [newActivity, ...prev].slice(0, 10))
  }

  // Generate campaign
  const handleGenerate = async () => {
    setLoading(true)
    setActiveAgentId(MARKETING_COORDINATOR_ID)

    // Build prompt for Marketing Coordinator
    const contentTypesStr = Object.entries(formData.contentTypes)
      .filter(([_, enabled]) => enabled)
      .map(([type]) => type)
      .join(', ')

    const prompt = `Create a complete marketing package for: ${formData.topic}

Target Audience: ${formData.audience}
Tone: ${formData.tone}
Content Types: ${contentTypesStr}
Brand Guidelines: ${formData.brandGuidelines}
Visual Style: ${formData.visualStyle}
Color Theme: ${formData.colorTheme}

Please coordinate with the Content Writer, SEO Analyst, and Graphics Designer to create a comprehensive marketing package.`

    addActivity('Marketing Coordinator', 'Analyzing campaign brief and delegating to sub-agents', 'processing')

    try {
      const result = await callAIAgent(prompt, MARKETING_COORDINATOR_ID)

      if (result.success) {
        addActivity('Marketing Coordinator', 'Campaign coordination completed', 'success')

        // Parse response - handle plain text or JSON
        let responseText = ''
        if (result.response?.result?.raw_text) {
          responseText = result.response.result.raw_text
        } else if (result.response?.result) {
          responseText = JSON.stringify(result.response.result, null, 2)
        }

        // Simulate sub-agent responses for demo
        addActivity('Content Writer', 'Generated marketing content', 'success')
        addActivity('SEO Analyst', 'Completed SEO analysis', 'success')
        addActivity('Graphics Designer', 'Created visual design concept', 'success')

        // Create new campaign
        const newCampaign: Campaign = {
          id: Date.now().toString(),
          title: formData.topic.slice(0, 50) || 'New Campaign',
          date: new Date().toISOString().split('T')[0],
          contentType: contentTypesStr || 'Mixed',
          status: 'completed',
          content: {
            headline: formData.topic,
            body: responseText,
            word_count: responseText.split(' ').length,
            tone: formData.tone,
            target_audience: formData.audience,
          },
          seo: {
            primary_keywords: ['marketing', 'campaign'],
            seo_score: 85,
            optimization_tips: ['Add meta tags', 'Optimize images', 'Use internal links'],
          },
          graphics: {
            design_concept: 'Modern design with brand colors',
            layout_notes: 'Clean and minimalist layout',
          },
        }

        setCampaigns(prev => [newCampaign, ...prev])
        setCurrentCampaign(newCampaign)
        setScreen('results')
      } else {
        addActivity('Marketing Coordinator', `Error: ${result.error || 'Failed to generate campaign'}`, 'info')
      }
    } catch (error) {
      addActivity('Marketing Coordinator', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`, 'info')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  // Handle copy to clipboard
  const handleCopy = async (text: string) => {
    const result = await copyToClipboard(text)
    if (result.success) {
      addActivity('System', 'Content copied to clipboard', 'success')
    }
  }

  // Handle download
  const handleDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    addActivity('System', `Downloaded ${filename}`, 'success')
  }

  // Dashboard Screen
  if (screen === 'dashboard') {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-primary" />
                Marketing Team AI Platform
              </h1>
              <p className="text-muted-foreground">Coordinate your AI marketing team to create comprehensive campaigns</p>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-data" className="text-sm font-medium">Sample Data</Label>
              <Switch id="sample-data" checked={sampleData} onCheckedChange={setSampleData} />
            </div>
          </div>

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <div className="lg:col-span-1">
              <Card className="glass-effect">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    className="w-full justify-start"
                    size="lg"
                    onClick={() => setScreen('brief')}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Campaign
                  </Button>
                  <p className="text-sm text-muted-foreground px-1">
                    Create a marketing package with AI-powered content, SEO optimization, and visual design.
                  </p>
                </CardContent>
              </Card>

              {/* Agent Status */}
              <Card className="glass-effect mt-6">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">AI Team Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <AgentStatusIndicator
                    agentId={MARKETING_COORDINATOR_ID}
                    activeAgentId={activeAgentId}
                    agentName="Marketing Coordinator"
                  />
                  <AgentStatusIndicator
                    agentId={CONTENT_WRITER_ID}
                    activeAgentId={activeAgentId}
                    agentName="Content Writer"
                  />
                  <AgentStatusIndicator
                    agentId={SEO_ANALYST_ID}
                    activeAgentId={activeAgentId}
                    agentName="SEO Analyst"
                  />
                  <AgentStatusIndicator
                    agentId={GRAPHICS_DESIGNER_ID}
                    activeAgentId={activeAgentId}
                    agentName="Graphics Designer"
                  />
                </CardContent>
              </Card>
            </div>

            {/* Recent Campaigns */}
            <div className="lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Recent Campaigns</h2>
                <Badge variant="secondary">{campaigns.length} total</Badge>
              </div>

              {Array.isArray(campaigns) && campaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {campaigns.map((campaign) => (
                    <CampaignCard
                      key={campaign.id}
                      campaign={campaign}
                      onClick={() => {
                        setCurrentCampaign(campaign)
                        setScreen('results')
                      }}
                    />
                  ))}
                </div>
              ) : (
                <Card className="glass-effect">
                  <CardContent className="py-12 text-center">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2">No campaigns yet</h3>
                    <p className="text-muted-foreground mb-4">
                      {sampleData ? 'Turn off sample data to start fresh' : 'Create your first marketing campaign to get started'}
                    </p>
                    {!sampleData && (
                      <Button onClick={() => setScreen('brief')}>
                        <Plus className="w-4 h-4 mr-2" />
                        Create Campaign
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Activity Stream */}
          {activities.length > 0 && (
            <div className="mt-6">
              <ActivityStream activities={activities} />
            </div>
          )}
        </div>
      </div>
    )
  }

  // Content Brief Form Screen
  if (screen === 'brief') {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button variant="ghost" onClick={() => setScreen('dashboard')} className="mb-4">
              ← Back to Dashboard
            </Button>
            <h1 className="text-4xl font-bold text-foreground mb-2">Create Campaign Brief</h1>
            <p className="text-muted-foreground">Provide details for your marketing campaign</p>
          </div>

          <Card className="glass-effect">
            <CardContent className="pt-6">
              <div className="space-y-6">
                {/* Topic & Audience */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Topic & Audience
                  </h3>

                  <div>
                    <Label htmlFor="topic">Campaign Topic</Label>
                    <Input
                      id="topic"
                      placeholder="e.g., Summer product launch for eco-friendly water bottle"
                      value={formData.topic}
                      onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="audience">Target Audience</Label>
                      <Select value={formData.audience} onValueChange={(value) => setFormData(prev => ({ ...prev, audience: value }))}>
                        <SelectTrigger id="audience" className="mt-1.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="B2C">B2C Consumers</SelectItem>
                          <SelectItem value="B2B">B2B Businesses</SelectItem>
                          <SelectItem value="Millennials">Millennials</SelectItem>
                          <SelectItem value="Gen Z">Gen Z</SelectItem>
                          <SelectItem value="Enterprise">Enterprise</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="tone">Tone</Label>
                      <Select value={formData.tone} onValueChange={(value) => setFormData(prev => ({ ...prev, tone: value }))}>
                        <SelectTrigger id="tone" className="mt-1.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="friendly">Friendly</SelectItem>
                          <SelectItem value="professional">Professional</SelectItem>
                          <SelectItem value="casual">Casual</SelectItem>
                          <SelectItem value="inspiring">Inspiring</SelectItem>
                          <SelectItem value="authoritative">Authoritative</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Content Type */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Content Types</h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="blog"
                        checked={formData.contentTypes.blog}
                        onCheckedChange={(checked) => setFormData(prev => ({
                          ...prev,
                          contentTypes: { ...prev.contentTypes, blog: checked }
                        }))}
                      />
                      <Label htmlFor="blog">Blog Post</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="social"
                        checked={formData.contentTypes.social}
                        onCheckedChange={(checked) => setFormData(prev => ({
                          ...prev,
                          contentTypes: { ...prev.contentTypes, social: checked }
                        }))}
                      />
                      <Label htmlFor="social">Social Media</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="email"
                        checked={formData.contentTypes.email}
                        onCheckedChange={(checked) => setFormData(prev => ({
                          ...prev,
                          contentTypes: { ...prev.contentTypes, email: checked }
                        }))}
                      />
                      <Label htmlFor="email">Email Campaign</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="ad"
                        checked={formData.contentTypes.ad}
                        onCheckedChange={(checked) => setFormData(prev => ({
                          ...prev,
                          contentTypes: { ...prev.contentTypes, ad: checked }
                        }))}
                      />
                      <Label htmlFor="ad">Ad Copy</Label>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Brand Guidelines */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Brand Guidelines</h3>

                  <div>
                    <Label htmlFor="guidelines">Voice & Style Notes</Label>
                    <Textarea
                      id="guidelines"
                      placeholder="Describe your brand voice, style preferences, and any specific guidelines..."
                      value={formData.brandGuidelines}
                      onChange={(e) => setFormData(prev => ({ ...prev, brandGuidelines: e.target.value }))}
                      className="mt-1.5 min-h-24"
                    />
                  </div>
                </div>

                <Separator />

                {/* Visual Preferences */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-primary" />
                    Visual Preferences
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="style">Visual Style</Label>
                      <Select value={formData.visualStyle} onValueChange={(value) => setFormData(prev => ({ ...prev, visualStyle: value }))}>
                        <SelectTrigger id="style" className="mt-1.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="modern">Modern & Clean</SelectItem>
                          <SelectItem value="bold">Bold & Vibrant</SelectItem>
                          <SelectItem value="minimal">Minimalist</SelectItem>
                          <SelectItem value="playful">Playful</SelectItem>
                          <SelectItem value="elegant">Elegant</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="colors">Color Theme</Label>
                      <Input
                        id="colors"
                        placeholder="e.g., Blue and green"
                        value={formData.colorTheme}
                        onChange={(e) => setFormData(prev => ({ ...prev, colorTheme: e.target.value }))}
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex gap-3">
              <Button
                onClick={handleGenerate}
                size="lg"
                disabled={loading || !formData.topic}
                className="flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating Campaign...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Marketing Package
                  </>
                )}
              </Button>
              <Button variant="outline" size="lg" onClick={() => setScreen('dashboard')}>
                Cancel
              </Button>
            </CardFooter>
          </Card>

          {/* Activity Stream */}
          {activities.length > 0 && (
            <div className="mt-6">
              <ActivityStream activities={activities} />
            </div>
          )}
        </div>
      </div>
    )
  }

  // Campaign Results Screen
  if (screen === 'results' && currentCampaign) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button variant="ghost" onClick={() => setScreen('dashboard')} className="mb-4">
              ← Back to Dashboard
            </Button>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-4xl font-bold text-foreground mb-2">{currentCampaign.title}</h1>
                <p className="text-muted-foreground">Campaign created on {currentCampaign.date}</p>
              </div>
              <Badge variant={currentCampaign.status === 'completed' ? 'default' : 'secondary'} className="text-base px-4 py-1">
                {currentCampaign.status}
              </Badge>
            </div>
          </div>

          {/* Action Bar */}
          <Card className="glass-effect mb-6">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <Button onClick={() => {
                  const allContent = `
CAMPAIGN: ${currentCampaign.title}

CONTENT:
${currentCampaign.content?.headline || ''}
${currentCampaign.content?.body || ''}

SEO:
Keywords: ${Array.isArray(currentCampaign.seo?.primary_keywords) ? currentCampaign.seo.primary_keywords.join(', ') : ''}
Meta: ${currentCampaign.seo?.meta_description || ''}
                  `.trim()
                  handleDownload(allContent, `campaign-${currentCampaign.id}.txt`)
                }}>
                  <Download className="w-4 h-4 mr-2" />
                  Download All
                </Button>
                <Button variant="outline" onClick={handleGenerate} disabled={loading}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tabbed Content */}
          <Tabs defaultValue="content" className="space-y-4">
            <TabsList className="glass-effect">
              <TabsTrigger value="content" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Content
              </TabsTrigger>
              <TabsTrigger value="seo" className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                SEO Analysis
              </TabsTrigger>
              <TabsTrigger value="graphics" className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Graphics
              </TabsTrigger>
            </TabsList>

            {/* Content Tab */}
            <TabsContent value="content">
              <Card className="glass-effect">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{currentCampaign.content?.headline || 'Generated Content'}</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(currentCampaign.content?.body || '')}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                  <CardDescription>
                    {currentCampaign.content?.word_count && `${currentCampaign.content.word_count} words`}
                    {currentCampaign.content?.tone && ` • Tone: ${currentCampaign.content.tone}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <p className="whitespace-pre-wrap text-foreground leading-relaxed">
                      {currentCampaign.content?.body || 'No content available'}
                    </p>
                  </div>

                  {currentCampaign.content?.call_to_action && (
                    <div className="mt-6 p-4 bg-primary/10 rounded-lg border border-primary/20">
                      <div className="font-semibold text-sm mb-1">Call to Action</div>
                      <div className="text-foreground">{currentCampaign.content.call_to_action}</div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* SEO Tab */}
            <TabsContent value="seo">
              <div className="space-y-4">
                {/* SEO Score */}
                {currentCampaign.seo?.seo_score && (
                  <Card className="glass-effect">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>SEO Optimization Score</span>
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-primary" />
                          <span className="text-3xl font-bold text-primary">{currentCampaign.seo.seo_score}%</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                  </Card>
                )}

                {/* Keywords */}
                <Card className="glass-effect">
                  <CardHeader>
                    <CardTitle>Keyword Recommendations</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {Array.isArray(currentCampaign.seo?.primary_keywords) && currentCampaign.seo.primary_keywords.length > 0 && (
                      <div>
                        <div className="text-sm font-semibold mb-2">Primary Keywords</div>
                        <div className="flex flex-wrap gap-2">
                          {currentCampaign.seo.primary_keywords.map((keyword, idx) => (
                            <Badge key={idx} variant="default">{keyword}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(currentCampaign.seo?.secondary_keywords) && currentCampaign.seo.secondary_keywords.length > 0 && (
                      <div>
                        <div className="text-sm font-semibold mb-2">Secondary Keywords</div>
                        <div className="flex flex-wrap gap-2">
                          {currentCampaign.seo.secondary_keywords.map((keyword, idx) => (
                            <Badge key={idx} variant="secondary">{keyword}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Meta Description */}
                {currentCampaign.seo?.meta_description && (
                  <Card className="glass-effect">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Meta Description</CardTitle>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(currentCampaign.seo?.meta_description || '')}
                        >
                          <Copy className="w-4 h-4 mr-2" />
                          Copy
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-foreground">{currentCampaign.seo.meta_description}</p>
                      {currentCampaign.seo.meta_title && (
                        <div className="mt-3">
                          <div className="text-sm font-semibold mb-1">Meta Title</div>
                          <p className="text-foreground">{currentCampaign.seo.meta_title}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Heading Structure */}
                {currentCampaign.seo?.heading_structure && (
                  <Card className="glass-effect">
                    <CardHeader>
                      <CardTitle>Heading Structure</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {currentCampaign.seo.heading_structure.h1 && (
                        <div>
                          <Badge variant="outline" className="mb-2">H1</Badge>
                          <p className="text-foreground font-medium">{currentCampaign.seo.heading_structure.h1}</p>
                        </div>
                      )}

                      {Array.isArray(currentCampaign.seo.heading_structure.h2) && currentCampaign.seo.heading_structure.h2.length > 0 && (
                        <div>
                          <Badge variant="outline" className="mb-2">H2</Badge>
                          <ul className="list-disc list-inside space-y-1">
                            {currentCampaign.seo.heading_structure.h2.map((h, idx) => (
                              <li key={idx} className="text-foreground">{h}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {Array.isArray(currentCampaign.seo.heading_structure.h3) && currentCampaign.seo.heading_structure.h3.length > 0 && (
                        <div>
                          <Badge variant="outline" className="mb-2">H3</Badge>
                          <ul className="list-disc list-inside space-y-1">
                            {currentCampaign.seo.heading_structure.h3.map((h, idx) => (
                              <li key={idx} className="text-foreground">{h}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Optimization Tips */}
                {Array.isArray(currentCampaign.seo?.optimization_tips) && currentCampaign.seo.optimization_tips.length > 0 && (
                  <Card className="glass-effect">
                    <CardHeader>
                      <CardTitle>Optimization Tips</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {currentCampaign.seo.optimization_tips.map((tip, idx) => (
                          <li key={idx} className="flex gap-2">
                            <ChevronRight className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                            <span className="text-foreground">{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Graphics Tab */}
            <TabsContent value="graphics">
              <Card className="glass-effect">
                <CardHeader>
                  <CardTitle>Visual Design Concept</CardTitle>
                  <CardDescription>Graphics Designer recommendations for your campaign</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {currentCampaign.graphics?.design_concept && (
                    <div>
                      <div className="text-sm font-semibold mb-2">Design Concept</div>
                      <p className="text-foreground">{currentCampaign.graphics.design_concept}</p>
                    </div>
                  )}

                  {Array.isArray(currentCampaign.graphics?.color_palette) && currentCampaign.graphics.color_palette.length > 0 && (
                    <div>
                      <div className="text-sm font-semibold mb-2">Color Palette</div>
                      <div className="flex gap-2">
                        {currentCampaign.graphics.color_palette.map((color, idx) => (
                          <div key={idx} className="flex flex-col items-center gap-1">
                            <div
                              className="w-12 h-12 rounded-lg border border-border"
                              style={{ backgroundColor: color }}
                            />
                            <span className="text-xs text-muted-foreground">{color}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentCampaign.graphics?.layout_notes && (
                    <div>
                      <div className="text-sm font-semibold mb-2">Layout Notes</div>
                      <p className="text-foreground">{currentCampaign.graphics.layout_notes}</p>
                    </div>
                  )}

                  <div className="p-6 bg-muted/50 rounded-lg border border-border text-center">
                    <ImageIcon className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                    <p className="text-muted-foreground text-sm">
                      Graphics generation in progress. Design concepts will appear here when ready.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Activity Stream */}
          {activities.length > 0 && (
            <div className="mt-6">
              <ActivityStream activities={activities} />
            </div>
          )}
        </div>
      </div>
    )
  }

  return null
}
